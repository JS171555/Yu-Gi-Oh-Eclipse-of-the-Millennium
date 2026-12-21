# Online PvP — Eclipse of the Millennium

O modo Online PvP reutiliza o motor de duelo existente. O servidor autoritativo importa `createGame` e `applyAction`, valida ações no servidor e distribui snapshots versionados para os dois clientes. O modo NPC e as demais funcionalidades permanecem independentes da infraestrutura online.

## Arquitetura de produção

- **Vercel:** hospeda somente o frontend estático do jogo.
- **Render:** hospeda o servidor Node.js persistente e o endpoint WebSocket `wss://eclipse-pvp-server.onrender.com/ws`.
- O frontend usa `VITE_PVP_WS_URL` como endpoint explícito. Se essa variável não estiver definida no build HTTPS, o cliente usa o mesmo endpoint Render como fallback. Em desenvolvimento local sem variável, usa `ws://127.0.0.1:8787/ws`.

A função de PvP da Vercel foi removida: não existe mais uma pasta `api/` com rotas do jogo nem configuração de função no `vercel.json`. `server/pvp-server.cjs` é o bundle Node autocontido usado pelo comando standalone do servidor Render. Para regenerar esse bundle após alterar o servidor ou o motor, execute:

```bash
npx esbuild server/authoritative-server.ts --bundle --platform=node --format=cjs --external:node:* --outfile=server/pvp-server.cjs
```

## Servidor Render

O serviço usa `npm run pvp:server:standalone`. Configure `PVP_SERVER_MODE=standalone`, `PVP_HOST=0.0.0.0` e `PORT` conforme fornecida pelo Render. A fila, salas, sockets e revisões ficam na memória do processo; rode uma única réplica. Reiniciar o processo encerra os duelos ativos.

## Frontend Vercel

No projeto `forbidden-memories-duel`, a variável pública `VITE_PVP_WS_URL` deve ser definida como `wss://eclipse-pvp-server.onrender.com/ws` para Production, Preview e Development. Como variável `VITE_`, ela é incorporada no bundle durante o build; uma mudança exige novo deployment para atualizar o frontend de produção. Não configurar função, proxy ou rewrite de PvP na Vercel.

## Protocolo e funcionalidades

O servidor mantém fila FIFO, pareamento, assentos `player`/`opponent`, token de retomada, reconexão, ações idempotentes, revanche e encerramento explícito. O deck ativo é enviado pelo cliente e validado pelo servidor. Cada ação inclui `actionId` e `baseRevision`; cada jogador recebe sua própria perspectiva, com a mão e o deck do oponente ocultos.

A reconexão usa token de sala por até 30 segundos. Quando um socket é substituído, o anterior perde autoridade. Uma desconexão é comunicada ao oponente; `session.leave` encerra explicitamente a sala. Após o resultado, ambos precisam aceitar a revanche para reiniciar a mesma sala com os decks originais.

## Robustez de conexão (dez/2026)

- **Cartas ocultas**: o servidor envia cartas viradas do oponente com `cardId: 0`, e também zera o `cardId` dos eventos `draw` e `summon` virado do oponente. A interface usa `db.findCard(id)` (devolve `undefined` para 0/ids desconhecidos) em vez de `db.getCard`, e a prévia local de jogadas (`ActionPanel`) nunca lança.
- **Heartbeat**: o servidor envia ping WebSocket a cada 15 s e encerra (`terminate`) quem não respondeu ao anterior, disparando a janela de reconexão. O cliente manda `{type:'ping'}` a cada 15 s (servidor responde `{type:'pong'}`) e derruba a conexão se nada chegar em 40 s.
- **Reconexão no cliente**: um único socket por vez; eventos de sockets antigos são ignorados; uma única tentativa agendada por vez, com backoff 1 s → 15 s e até 15 tentativas (cobre o "acordar" do Render). Reconecta na hora ao voltar a aba ou a internet.
- **Retomada**: `roomId` e `resumeToken` ficam no `sessionStorage` da aba (sobrevivem a F5, somem ao fechar a aba ou sair). Na retomada o servidor devolve o snapshot da revisão atual; snapshots com revisão menor são descartados no cliente.
- **Servidor**: ao retomar, o socket antigo perde a autoridade e é fechado; janela de reconexão de 5 min (`PVP_GRACE_MS`, padrão 300000); quando a janela expira o jogador que ficou recebe `duel.peer: left` e todos os recursos são liberados.
- **Limite conhecido**: salas ficam em memória. Se o processo do Render reiniciar, a retomada recebe `ROOM_EXPIRED` e o jogador volta ao lobby com aviso — não há recuperação do duelo nesse caso.
- `ping`/`pong` são aditivos; a versão do protocolo (`eclipse-pvp-v1`) não mudou.

## Queda de um dos lados (iPhone × Android)

- Queda do **oponente** não bloqueia a tela: aparece só o aviso "O oponente perdeu a conexão e está voltando…" com a contagem da janela de reconexão, sem botão de saída (antes o painel "Voltar ao lobby PvP" aparecia para quem estava bem, e tocar nele encerrava a partida dos dois).
- Queda da **própria** conexão: o painel "Reconectando…" esconde a saída para o lobby por 20 s (`RECOVERY_EXIT_DELAY_MS`); ela aparece de imediato só em erro definitivo (sala expirada).
- O cliente nunca desiste sozinho de reconectar enquanto há uma sala; quem encerra é o servidor (`ROOM_EXPIRED`).
- Jogada tentada sem conexão dispara a reconexão na hora.
- No iPhone/iPad (Safari ou app da tela inicial), a sessão também fica no `localStorage` por 10 min, pois o iOS descarta abas em segundo plano e a página recarrega sem o `sessionStorage`. Android/Windows continuam só com `sessionStorage`.
- Testes: `src/tests/onlinePeerStability.test.ts`.

## PvP Ranqueado (dez/2026)

Modo separado do PvP normal, com fila, progressão, placar e temporadas próprios. **O PvP normal não mudou e nunca concede XP ranqueado.**

### Fluxo
1. Na tela PvP há duas abas: **PvP Normal** (fluxo original) e **Ranqueado**.
2. Ranqueado: o cliente envia `queue.join` com `mode: 'ranked'` e `accessToken` (JWT da sessão Supabase). O campo `playerId` é **ignorado**.
3. O servidor valida o token no Supabase Auth (`auth.getUser`) e usa **o `user.id` verificado** como identidade. Token inválido → `INVALID_TOKEN`; sem backend configurado → `RANKED_UNAVAILABLE`; virada de temporada em curso → `SEASON_TRANSITION`.
4. Fila ranqueada própria (`rankedQueue`): pareia elos próximos; a janela de elo começa em 1 e cresce 1 a cada 15 s de espera (`RANKED_CONFIG.matchmaking`). Uma conta só pode ter uma fila/partida ranqueada por vez (nem joga contra si mesma).
5. O resultado é decidido pelo motor autoritativo (`room.state.winner`). O servidor chama `ranked_record_match` com `match_id = roomId`. **O cliente nunca envia resultado nem XP.** Sem revanche no ranqueado (`RANKED_NO_REMATCH`): cada partida nova passa pela fila.
6. Abandono: `session.leave` no meio do duelo, ou queda sem retorno dentro de `PVP_GRACE_MS`, é derrota de quem saiu; se os dois sumirem a partida é anulada (sem XP).
7. O servidor envia `ranked.result` (privado, com antes/depois/XP/promoção) e reenvia em `session.resume`. Em falha do banco, tenta de novo (1 s … 60 s); o `match_id` único garante que repetir nunca duplica XP.

### Regras (arquivo único: `src/ranked/rankConfig.ts`)
- 6 elos: Esmeralda, Bronze, Prata, Ouro, Platina, Lendário. Cada elo: `xpPerStar`, `winXp`, `lossXp` (a penalidade cresce com o elo; o XP por estrela também).
- Barra cheia = +1 estrela (o excedente passa para a próxima barra). 5 estrelas = barra cheia; **a vitória seguinte promove**, começando o novo elo com 1 estrela. Lendário não promove além.
- Derrota remove XP; se a barra esvazia perde 1 estrela (levando o resto da penalidade), e na 1ª estrela rebaixa para a 4ª estrela do elo anterior. Com 5 estrelas, perder volta a 4. Piso: Esmeralda 1 estrela, XP nunca negativo.
- Lógica pura e testada em `src/ranked/rankProgression.ts`. O servidor calcula com a mesma função e o banco valida faixas.

### Banco (`supabase/migrations/20261220000000_ranked_pvp.sql`, aditiva)
Tabelas: `ranked_seasons`, `ranked_profiles`, `ranked_matches` (PK `match_id` = idempotência), `ranked_rank_changes` (promoções, rebaixamentos, resets), `ranked_season_results` (placar final de cada temporada).
- **RLS** ligada em todas; clientes só têm `SELECT` das próprias linhas. Não existe política/grant de escrita para `anon`/`authenticated`.
- Leitura pública controlada por funções `SECURITY DEFINER`: `ranked_leaderboard(limit, offset)`, `ranked_my_position()`, `ranked_season_info()`, `ranked_season_leaderboard(temporada, …)`, `ranked_ensure_my_profile(nome)`.
- Escrita só por funções executáveis **apenas pelo `service_role`**: `ranked_record_match` (atômica: trava as duas linhas em ordem fixa, checa duplicidade, versão otimista e temporada ativa), `ranked_server_profile`, e as de temporada abaixo.
- Placar: ordem = elo ↓, estrelas ↓, XP da barra ↓, XP sazonal ↓, vitórias da temporada ↓, `user_id` (desempate determinístico). Índice composto em expressões cobre a ordenação, a paginação (`limit/offset`) e a posição do jogador (comparação de tupla, sem varrer a tabela ordenada).
- **Aplicar**: rode o arquivo no SQL Editor do Supabase (ou `supabase db push`). Nenhuma tabela existente é alterada.

### Temporadas e soft reset
- Mensais (UTC), chave `AAAA-MM`. O servidor chama `maintainSeasons()` ao subir e a cada `RANKED_SEASON_CHECK_MS` (10 min). Cada passo é idempotente no banco:
  1. `ranked_season_begin_rollover`: trava, marca a temporada `closing`, cria a próxima (`upcoming`) e **grava o placar final** em `ranked_season_results` (`ON CONFLICT DO NOTHING`).
  2. Lotes (`ranked_season_pending_batch` + `ranked_season_apply_reset`): o servidor calcula o soft reset com a config central; o banco só altera perfis que ainda estão na temporada antiga — nunca reseta duas vezes e retoma de onde parou após queda.
  3. `ranked_season_complete_rollover`: fecha a antiga e ativa a nova (índice único garante uma só ativa).
- Durante a virada o ranqueado fica indisponível por instantes (`SEASON_TRANSITION`).
- **Fórmula** (`src/ranked/seasonReset.ts`): regressão à âncora, no estilo do soft reset de ladders baseadas em Elo/Glicko: `novo = âncora + retenção × (score − âncora)` para quem está acima da âncora (Bronze, retenção 0,5); quem está abaixo não sobe. A barra de XP volta a 0, nunca começa com 5 estrelas e há teto de partida (Ouro, 2 estrelas). Ordem relativa preservada, ninguém repete o elo anterior com XP cheio, e os melhores começam mais acima. Tudo ajustável em `RANKED_CONFIG.softReset`.
- Histórico acessível: `ranked_season_results` (próprias temporadas na UI) e `ranked_season_leaderboard`.
- Opcional: também é possível agendar `maintainSeasons` via `pg_cron`/Edge Function; as funções SQL são seguras para chamadas concorrentes.

### Segurança — resumo
Identidade = JWT verificado no servidor; resultado = motor autoritativo; XP = calculado no servidor; escrita = `service_role` (apenas no Render, `SUPABASE_SERVICE_ROLE_KEY`); idempotência = `match_id` único; concorrência = trava de linhas + versão; RLS + `REVOKE` para clientes. O frontend só usa a chave publicável.

### Interface e animação
`src/components/ranked/` (`RankedPanel`, `RankEmblem`, `RankStars`, `RankedResultCard`), dados em `src/ranked/rankedApi.ts` + `rankedStore.ts` (nada no `localStorage`; trocar de conta limpa o estado). O emblema usa `src/lib/rank-emblem/` (GSAP já existente, carregamento sob demanda, `destroy()` ao trocar de elo/desmontar, estado final se `prefers-reduced-motion`). Assets em `public/assets/ranked/` (`rank-*.webp`, `star.webp` 160 px com alpha, 7 KB).

### Testes
`rankedProgression` (regras, soft reset, pareamento), `rankedBackend` (SQL real em Postgres WASM/PGlite: idempotência, concorrência, RLS, placar, temporadas e retomada), `rankedServer` (WebSocket: token, identidade forjada, normal sem XP, abandono, queda), `rankedProtocol`.

### Limites conhecidos
- Salas e filas continuam em memória; se o Render reiniciar no meio de uma partida ranqueada, ela é perdida sem XP (nenhuma penalidade).
- Resultados pendentes por falha prolongada do banco (>~100 s de tentativas) ficam apenas em memória.
- Não há limite anti-conluio (dois amigos combinando resultados) nem relógio de turno: quem fica parado sem agir segura a partida.
- `pvp-server.cjs` agora inclui `@supabase/supabase-js` (~1,8 MB).
