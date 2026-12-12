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
