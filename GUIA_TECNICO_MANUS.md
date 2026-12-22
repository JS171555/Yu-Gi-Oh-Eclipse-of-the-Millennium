# Guia técnico — Yu-Gi-Oh! Eclipse of the Millennium

Este documento descreve o código que está no repositório. Use-o antes de alterar o motor, os stores, o fluxo de telas, o PvP ou a persistência. Quando uma regra deste guia entrar em conflito com o código, confirme primeiro o comportamento atual nos ficheiros indicados e atualize este documento junto com a alteração estrutural.

## Sumário

1. [Regras de manutenção](#1-regras-de-manutenção)
2. [Estado atual do produto](#2-estado-atual-do-produto)
3. [Stack, requisitos e comandos](#3-stack-requisitos-e-comandos)
4. [Arquitetura e organização dos ficheiros](#4-arquitetura-e-organização-dos-ficheiros)
5. [Fluxo da aplicação e telas](#5-fluxo-da-aplicação-e-telas)
6. [Motor de duelo e mecânicas](#6-motor-de-duelo-e-mecânicas)
7. [IA, deck, coleção e recompensas](#7-ia-deck-coleção-e-recompensas)
8. [Autenticação, sincronização e persistência](#8-autenticação-sincronização-e-persistência)
9. [Online PvP e WebSocket](#9-online-pvp-e-websocket)
10. [Dados gerados](#10-dados-gerados)
11. [Interface, animações, responsividade e PWA](#11-interface-animações-responsividade-e-pwa)
12. [Vercel e Render](#12-vercel-e-render)
13. [Diagnóstico](#13-diagnóstico)
14. [Receitas de manutenção](#14-receitas-de-manutenção)
15. [Testes e checklist](#15-testes-e-checklist)
16. [Problemas conhecidos e limites](#16-problemas-conhecidos-e-limites)
17. [Licenças e marcas](#17-licenças-e-marcas)

---

## 1. Regras de manutenção

1. **O motor é a autoridade da partida.** Toda jogada deve ser representada por um `GameAction` e passar por `gameStore.dispatch`, `applyAction()` ou `tryAction()`. Componentes React não devem alterar `GameState` diretamente.
2. **O motor deve continuar puro e determinístico.** Não use React, DOM, `localStorage`, `Date.now()` ou `Math.random()` em `src/engine/`. Use o RNG de `src/utils/random.ts` e preserve o seed no estado.
3. **O mesmo motor é usado no PvP.** Alterações em `src/engine/`, `src/types/`, `src/online/` ou `server/authoritative-server.ts` podem exigir a regeneração de `server/pvp-server.cjs`.
4. **A apresentação não pode decidir regras.** Timers, `animationend` e efeitos visuais precisam de fallback e cleanup. Uma animação interrompida não pode desfazer uma ação já aceita pelo motor.
5. **Dados derivados não devem ser editados manualmente.** Altere `data-source/` ou `scripts/build-data.mjs` e rode `npm run data:build`.
6. **A IA vê somente informação pública.** Use `src/ai/observation.ts`; não exponha cartas ocultas no estado entregue à IA.
7. **Preserve contratos de UI.** `data-testid`, `aria-*`, nomes de callbacks e handlers são usados pelos testes e pelos fluxos de navegação.
8. **Mudanças persistidas precisam de sanitização.** Se o formato de uma chave mudar, aceite o formato antigo ou migre os dados na leitura.
9. **Uma correção de regra precisa de teste.** Use seeds fixas para cenários com RNG e teste também a rejeição da ação inválida.
10. **Não confunda build com deploy.** `dist/` é gerado pelo Vite. O servidor PvP usa um bundle separado em `server/pvp-server.cjs`.

---

## 2. Estado atual do produto

O projeto é uma SPA React com suporte a PWA. O duelo local, as regras, a IA, a coleção e o editor funcionam no navegador. O Supabase é opcional e serve para autenticação e sincronização individual do save. O Online PvP usa um servidor Node/WebSocket separado e autoritativo.

A campanha completa ainda não está implementada. A entrada **CAMPAIGN** mostra o aviso `COMING SOON`.

### Menu principal atual

`src/components/TitleScreen.tsx` renderiza uma opção por vez num círculo. A ordem é:

| Ordem | `id` | `data-testid` | Resultado |
| ---: | --- | --- | --- |
| 1 | `demo` | `menu-demo` | Introdução de Simon Muran e duelo demonstrativo |
| 2 | `campaign` | `menu-campaign` | Aviso de campanha em breve |
| 3 | `free-duel` | `menu-free-duel` | Seleção de duelistas desbloqueados |
| 4 | `online` | `menu-online` | Lobby, fila e duelo PvP |
| 5 | `deck` | `menu-deck` | Editor de coleção e deck |
| 6 | `card-shop` | `menu-card-shop` | Aviso de loja em breve (desativada, como a campanha) |
| 7 | `settings` | `menu-settings` | Configurações de efeitos e movimento |
| 8 | `special-events` | `menu-special-events` | Eventos especiais de Iona |
| 9 | `logout` | `menu-logout` | Logout e retorno à autenticação |

As setas anterior/próxima ficam dentro do círculo. A opção `logout` usa o callback `logout` já existente em `App.tsx`; o callback chama `useAuthStore.getState().signOut()` e limpa os dados locais da conta anterior.

### Conteúdo narrativo disponível

- Simon Muran, id 1: demonstração e diálogo pós-duelo quando a entrada veio de `DEMO`.
- Guarda Real, id 41: desbloqueio e diálogo depois do caminho de Simon.
- Iona, id 40: introdução, duelo, transformação e diálogo de libertação.
- Free Duel: seleção dos duelistas liberados por vitórias e contadores locais.

A disponibilidade de efeitos de cartas varia. Cartas ainda não implementadas permanecem fora dos decks jogáveis.

---

## 3. Stack, requisitos e comandos

### Dependências principais

- React 19 e React DOM 19.
- TypeScript 5.9 em modo strict.
- Vite 7 e `@vitejs/plugin-react`.
- Zustand 5 para estado global.
- Supabase JS para autenticação e save remoto.
- `ws` para o servidor PvP.
- `tsx` para executar o servidor TypeScript em desenvolvimento.
- GSAP, `lucide-react`, Tailwind CSS 4 e `vite-plugin-pwa`.
- Vitest 3 para testes.

### Requisitos e instalação

Use Node.js compatível com Vite 7 e npm.

```bash
npm install
npm run dev
```

O frontend de desenvolvimento fica normalmente em `http://localhost:5173`. O projeto não versiona `package-lock.json`; use `npm install`, não `npm ci`, num clone limpo.

### Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Inicia o Vite em desenvolvimento. |
| `npm run typecheck` | Executa `tsc --noEmit` para o código incluído no `tsconfig.json`. |
| `npm test` | Executa os testes Vitest uma vez. |
| `npm run test:watch` | Executa Vitest em modo de observação. |
| `npx vitest run src/tests/menu.test.ts` | Executa um ficheiro de teste específico. |
| `npm run build` | Typecheck + build Vite + geração do service worker. |
| `npm run preview` | Serve `dist/` localmente. |
| `npm run data:build` | Regenera os JSONs de `src/data/`. |
| `npm run pvp:server` | Executa o servidor PvP TypeScript em desenvolvimento. |
| `npm run pvp:server:standalone` | Executa `server/pvp-server.cjs`, usado no Render. |

O `tsconfig.json` inclui apenas `src/`. O servidor TypeScript não é coberto pelo `npm run typecheck`; teste-o com `npm run pvp:server` ou com os testes de servidor.

---

## 4. Arquitetura e organização dos ficheiros

### Fluxo de dados

```text
React components
  ├─ ui/actions.ts ──► store/gameStore.ts ──► engine/gameEngine.ts
  ├─ ui/uiStore.ts  ◄── estado visual e prévias
  ├─ store/collectionStore.ts
  └─ online/onlineClient.ts ── WebSocket ──► server/authoritative-server.ts
                                                └─ engine/gameEngine.ts
```

O cliente local chama o motor através do store. O servidor PvP importa o mesmo motor, valida a ação recebida e envia snapshots específicos para cada assento.

### Ficheiros de entrada e roteamento

| Caminho | Responsabilidade |
| --- | --- |
| `src/main.tsx` | Monta `<App />` em `StrictMode` e importa a ordem global de CSS. |
| `src/App.tsx` | Roteador por estado (`openingStep`), fluxo narrativo, transições de pós-duelo e integração das telas. |
| `src/components/TitleScreen.tsx` | Splash/auth/menu circular, opções, navegação e transições de entrada/saída. |
| `src/components/AuthPanel.tsx` | Login, cadastro, Google, recuperação, nova senha e modo convidado. |
| `src/components/Arena.tsx` | Tabuleiro, ações, fases de entrada, resultado e duelo online/local. |
| `src/components/DeckEditor.tsx` | Coleção, deck ativo, rascunho e validação visual. |
| `src/components/FreeDuelScreen.tsx` | Seleção de duelistas e progresso local. |
| `src/components/OnlinePvpScreen.tsx` | Nome PvP, fila, recuperação, pareamento e entrada no duelo online. |
| `src/components/SettingsScreen.tsx` | Efeitos, movimento reduzido, sincronização Google e logout. |
| `src/components/SpecialEventsScreen.tsx` | Evento de Iona e acesso à introdução narrativa. |

### Diretórios

| Caminho | Conteúdo |
| --- | --- |
| `src/engine/` | Regras puras: turnos, campo, combate, fusões, rituais, efeitos, decks, drops e rank. |
| `src/ai/` | Observação filtrada, estratégia, decisão e execução do turno da IA. |
| `src/store/` | `gameStore`, `collectionStore`, `settingsStore` e `authStore`. |
| `src/ui/` | Ações, labels, ícones, efeitos visuais, progresso, fluxo narrativo e nome PvP. |
| `src/online/` | Tipos de protocolo, cliente WebSocket e janela de reconexão. |
| `src/types/` | Contratos de cartas, jogadores, campo e estado do duelo. |
| `src/data/` | JSONs gerados, diálogos e índice `db`. |
| `src/components/` | Telas, painéis, cartas, tabuleiro, efeitos e overlays. |
| `src/tests/` | 42 ficheiros de teste Vitest, fixtures e helpers. |
| `data-source/` | Fontes brutas de cartas, fusões, rituais, duelistas, drops e deck inicial. |
| `server/` | Fonte TypeScript do PvP e bundle CommonJS standalone. |
| `public/assets/` | Cenários, retratos, menu, eventos, intro, texturas e efeitos. |
| `public/cards/` | Imagens de cartas acessadas por `/cards/<id>.jpg`. |
| `docs/ONLINE-PVP.md` | Procedimentos específicos do PvP. |
| `dist/` | Saída gerada. Não editar nem versionar. |

### Ordem dos estilos

`src/main.tsx` importa nesta ordem:

1. `src/index.css` — base, menu, telas e estilos gerais.
2. `src/duel-field.css` — tabuleiro e campo.
3. `src/controls.css` — camada final de controles, cartas, painéis, LP e resultado.

Uma regra em `controls.css` pode substituir uma regra semelhante em `index.css`. Antes de criar um seletor, procure as regras existentes nos três ficheiros.

---

## 5. Fluxo da aplicação e telas

`App.tsx` usa estes valores de `OpeningStep`:

```text
splash
  └─ auth ou menu
       ├─ settings
       ├─ special-events ─► iona-intro ─► duelo ─► iona-post-duel
       ├─ deck
       ├─ free-duel ─► duelo
       ├─ online ─► duelo online
       └─ simon ─► duelo ─► simon-post-duel ─► royal-guard-dialogue ─► duelo
```

Quando existe `game` no `gameStore`, `App` renderiza primeiro `DuelEntry` quando necessário e depois `Arena`. As fases visuais são `duelists`, `field`, `scene` e `lp`; elas não mudam as regras do duelo.

`duelOriginRef` e `src/ui/storyFlow.ts` determinam o retorno e os diálogos pós-duelo. Ao criar uma nova entrada para uma partida, defina a origem correta. Sem isso, a vitória pode abrir o diálogo errado ou voltar ao menu incorreto.

### Caminhos de autenticação

- A splash decide entre `auth` e `menu` conforme a sessão atual.
- `AuthPanel` oferece e-mail, Google, recuperação/nova senha e convidado.
- `onGuest` muda para `menu` sem criar sessão Supabase.
- Uma sessão autenticada dispara sincronização do save.
- `Sair` e o logout das Configurações chamam o mesmo `logout` de `App.tsx`.
- A tela de Configurações usa entrada/saída animada. O botão de retorno espera a animação antes de voltar ao menu.

### Temporizadores narrativos

Os timers de pós-duelo estão em `App.tsx`: `SIMON_RESULT_HOLD_MS`, `IONA_RESULT_HOLD_MS`, `POST_DUEL_TRANSITION_SWAP_MS` e `POST_DUEL_TRANSITION_FALLBACK_MS`. O código deve limpar timers no cleanup e manter fallback quando depender de `animationend`.

---

## 6. Motor de duelo e mecânicas

A fachada está em `src/engine/gameEngine.ts`.

| Função | Responsabilidade |
| --- | --- |
| `createGame()` | Cria estado inicial, embaralha decks e distribui a mão. |
| `previewChain()` | Valida uma combinação sem alterar o estado. |
| `evaluateChain()` | Resolve cadeia de fusão/equipamento sem mutação. |
| `applyAction()` | Valida e aplica uma ação, devolvendo estado e `GameEvent[]`. |
| `tryAction()` | Converte `RuleError` em resultado consumível pela UI. |

O estado é clonado antes de cada ação. O RNG é um LCG de 32 bits guardado no estado; um seed fixo reproduz o cenário.

### Contratos e regras

`src/types/game.ts` define `GameState`, `GameAction`, `GameEvent`, `RuleError`, `Phase`, `WinReason` e `DuelStats`. As ações cobrem jogar cartas/cadeias, baixar cartas, mudar posição, atacar e encerrar turno.

Regras base atuais:

- 8000 LP iniciais.
- Mão inicial de 5 cartas.
- Sem ataque no primeiro turno.
- Uma jogada principal por turno (`hasPlayed`).
- Cartas baixadas podem ser ativadas sem limite por turno, quando a regra da carta permite.
- Deck de 40 cartas e máximo de 3 cópias.
- Vitória por LP, deck-out ou Exodia, conforme `WinReason`.
- Terreno beneficia tipos compatíveis com +500.
- Equipamentos aumentam em níveis de 500; Megamorph usa dois níveis.
- Cartas em `UNSUPPORTED` não podem ser usadas num deck válido.

| Módulo | Responsabilidade |
| --- | --- |
| `battleRules.ts` | Ataque, dano, ataque direto e confronto de posições. |
| `fieldEngine.ts` | Zonas, stats efetivos, terreno e destruição. |
| `fusionEngine.ts` | Fusões, equipamentos e cadeias. |
| `cardEffects.ts` | Magias, armadilhas, cartas não suportadas e Swords of Revealing Light. |
| `turnManager.ts` | Compra, troca de turno, LP, Exodia e fim da partida. |
| `deckManager.ts` | Validação de tamanho, cópias, cartas suportadas e preparação. |
| `duelRank.ts` | Rank 0–101 e faixas POW/TEC. |
| `drops.ts` | Recompensa determinística por rank e duelista. |
| `guardianStars.ts` | Relações entre estrelas guardiãs. |
| `queries.ts` | Consultas derivadas usadas pelo motor e pela UI. |
| `ritualMaterials.ts` | Validação e resolução de materiais de ritual. |

O servidor PvP chama `createGame()` e `applyAction()` com os mesmos contratos. Não crie uma regra paralela no servidor.

---

## 7. IA, deck, coleção e recompensas

### IA

- `src/ai/observation.ts` produz uma visão filtrada sem cartas ocultas do jogador.
- `strategy.ts` pontua letalidade, trocas, risco de armadilha e segurança.
- `decisionEngine.ts` simula invocação, fusão, ritual, equipamento, magia, remoção e terreno.
- `opponentAI.ts` expõe `stepAI` para ações animadas e `playAITurn` para o turno inteiro.

`gameStore.stepOpponent()` deve impedir execução fora do turno da IA, depois de `winner` definido e durante partidas online. O caminho de saída deve incluir `end-turn` para que a IA não fique presa quando não encontrar uma jogada útil.

### Deck e coleção

`collectionStore.ts` mantém `owned`, `drops`, `deck` e `draftDeck`. O editor exige exatamente 40 cartas, máximo de 3 cópias, propriedade suficiente e cartas suportadas para iniciar um duelo. Cada alteração é gravada imediatamente: um `draftDeck` incompleto é preservado para continuar a edição após recarregar, enquanto `deck` continua a apontar para o último deck completo válido.

A coleção começa com `data-source/app/starter-deck.json`. O início de uma partida usa o deck salvo quando ele é válido e cai para o starter deck quando não é.

### Drops e progresso

Uma vitória local concede uma carta do pool oficial do duelista. O rank seleciona entre `SAPow`, `BCD` e `SATec`. `rewardAwarded` é marcado antes do registro para evitar duplicação. Partidas online não concedem drops.

Os progressos de Simon, Iona e Guarda Real ficam em `src/ui/freeDuelProgress.ts`. Ao adicionar um duelista, atualize dados, narrativa, `DuelOrigin`, progresso, tela Free Duel e testes.

---

## 8. Autenticação, sincronização e persistência

### Supabase

`src/lib/supabase.ts` lê:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

Se as duas variáveis existirem, cria um cliente Supabase com `persistSession`, `autoRefreshToken` e `detectSessionInUrl`. O frontend nunca deve receber uma service key.

`authStore.ts` usa `public.player_saves` com os campos `user_id`, `collection`, `progress`, `settings`, `pvp_name` e `updated_at`. O projeto pressupõe RLS por `auth.uid()` para que cada conta leia e grave apenas a própria linha. Alterações da coleção, do deck ou do rascunho são sincronizadas automaticamente com debounce de 250 ms; o logout aguarda o último autosave.

Ao autenticar, `syncUserData()` lê o save remoto, faz merge com o local e grava o resultado. O merge:

- mantém a maior quantidade de cada carta;
- une o histórico de drops;
- escolhe o deck remoto quando o deck local ainda é o starter;
- preserva o deck local quando ele já foi alterado;
- usa os maiores contadores de vitória;
- preserva configurações locais;
- usa o nome PvP local e, na ausência dele, o remoto.

A recuperação usa `/?reset=1` ou o hash `type=recovery`, muda `authView` para `update-password` e chama `supabase.auth.updateUser()`.

O logout chama `supabase.auth.signOut()` quando disponível e, mesmo que a chamada falhe, limpa `user`, `session`, coleção, progresso e nome PvP local. Essa limpeza impede que os dados da conta anterior apareçam para o próximo utilizador.

### Chaves locais

| Chave | Dono | Conteúdo |
| --- | --- | --- |
| `yugioh-eclipse:collection:v1` | `collectionStore.ts` | Coleção, drops, deck e rascunho |
| `eclipse-millennium:simon-defeated` / `-defeat-count` | `freeDuelProgress.ts` | Progresso de Simon |
| `eclipse-millennium:iona-defeated` / `-defeat-count` | `freeDuelProgress.ts` | Progresso de Iona |
| `eclipse-millennium:royal-guard-defeated` / `-defeat-count` | `freeDuelProgress.ts` | Progresso do Guarda Real |
| `eclipse:settings` | `settingsStore.ts` | `effectsMode` e `reducedMotion` |
| `eclipse:pvp-name` | `authStore.ts` / `ui/pvpStorage.ts` | Nome apresentado no PvP |
| `eclipse-pvp-session` | `onlineClient.ts` | Sala e token temporários de reconexão |

As leituras locais são sanitizadas. Para resetar o estado durante um teste manual, apague estas chaves em DevTools → Application → Local Storage/Session Storage.

---

## 9. Online PvP e WebSocket

A documentação operacional adicional está em [`docs/ONLINE-PVP.md`](docs/ONLINE-PVP.md).

### Arquitetura

```text
Frontend Vercel ── wss://.../ws ──► Render Node/WebSocket
                                         └─ engine + protocolo + salas em memória
```

`src/online/onlineClient.ts` seleciona o endpoint nesta ordem:

1. `VITE_PVP_WS_URL`, quando definido no build.
2. `wss://eclipse-pvp-server.onrender.com/ws` em páginas HTTPS.
3. `ws://127.0.0.1:8787/ws` em desenvolvimento HTTP.

O cliente usa `sessionStorage` para a sala e o `resumeToken`. Em iOS ou no modo standalone, grava também no `localStorage` por 10 minutos para sobreviver ao descarte do processo.

### Servidor autoritativo

`server/authoritative-server.ts`:

- mantém fila FIFO e salas em memória;
- valida identidade e deck no servidor;
- cria a partida com o mesmo `createGame()`;
- aplica ações com `applyAction()`;
- envia snapshots por perspectiva com `redactForSeat()`;
- oculta mão, deck e cartas viradas do oponente;
- remapeia eventos para o assento `player`/`opponent`;
- usa `actionId` para idempotência;
- usa `baseRevision` para detectar estado desatualizado;
- exige aceite dos dois jogadores para revanche;
- mantém heartbeat do WebSocket a cada 15 s;
- usa `PVP_GRACE_MS`, padrão de 300000 ms, para reconexão;
- descarta salas terminadas sem conexões depois de 10 minutos.

As salas e os sockets não são persistentes. Uma reinicialização do processo encerra as partidas ativas.

### Protocolo

A versão atual é `eclipse-pvp-v1` e o limite por mensagem é 64 KiB.

Mensagens do cliente: `queue.join`, `queue.cancel`, `session.leave`, `session.resume`, `duel.action`, `duel.rematch` e `ping`.

Mensagens do servidor: `queue.waiting`, `duel.found`, `duel.snapshot`, `duel.rejected`, `duel.peer`, `duel.rematch`, `duel.result`, `pong` e `error`.

O cliente envia ping de aplicação a cada 15 s. Se não receber mensagens durante 40 s, trata o socket como zumbi. Reconexões usam backoff de 1 s até 15 s, podem chegar a 15 tentativas agendadas e são aceleradas ao voltar o foco, a rede ou a página do bfcache. Uma ação sem confirmação em 6 s força a troca do socket.

Cartas ocultas chegam com `cardId: 0`. A interface deve usar `db.findCard()` e nunca `db.getCard(0)` para dados redigidos.

### Regenerar o bundle do servidor

Depois de alterar o motor, o protocolo ou o servidor:

```bash
npx esbuild server/authoritative-server.ts \
  --bundle --platform=node --format=cjs --external:node:* \
  --outfile=server/pvp-server.cjs
```

Comite o bundle regenerado junto com a fonte. Se mudar mensagens de forma incompatível, aumente `ONLINE_PROTOCOL_VERSION` e atualize cliente, servidor e testes.

### Teste local

```bash
npm run pvp:server
npm run dev
```

Abra duas janelas com armazenamento separado, entre em ONLINE nas duas e teste fila, ação, resultado, revanche e reconexão. Para testar o retorno, recarregue uma janela durante o duelo dentro da janela de reconexão.

---

## 10. Dados gerados

Os números atuais dos artefactos gerados são:

| Recurso | Quantidade |
| --- | ---: |
| Cartas | 722 |
| Entradas de fusão | 25.146 |
| Cartas de equipamento | 34 |
| Rituais | 24 |
| Duelistas e pools | 41 |
| Deck inicial | 40 |

`src/data/index.ts` expõe `db`, `IONA_DUELIST_ID = 40` e `ROYAL_GUARD_DUELIST_ID = 41`. `db.getCard()` e `db.getDuelist()` lançam erro para ids inexistentes. `db.findCard()` é a variante segura para a UI e devolve `undefined` para `0` ou ids desconhecidos.

`scripts/build-data.mjs` lê `data-source/ygofm-gamedata/` e `data-source/app/starter-deck.json`, valida referências e sobrescreve os JSONs em `src/data/`.

```bash
npm run data:build
git diff --stat -- src/data
npm test
```

Não edite `src/data/*.json` manualmente. Uma nova execução de `data:build` apagará a edição.

---

## 11. Interface, animações, responsividade e PWA

### CSS e responsive

- `src/index.css` contém o layout geral, menu, autenticação, configurações, eventos e transições.
- `src/duel-field.css` contém o campo e o tabuleiro.
- `src/controls.css` é a camada final de controles.
- `src/main.tsx` define a ordem de importação.
- Os assets usam caminhos absolutos, como `/cards/<id>.jpg` e `/assets/...`; a hospedagem deve servir a aplicação na raiz.

As telas principais têm regras desktop e breakpoints mobile. O menu circular, a autenticação, o editor de deck, as configurações e o PvP devem ser testados em retrato, paisagem e alturas reduzidas. A tela de Configurações usa uma grelha de cards que passa para uma coluna em telas pequenas.

### Transições atuais

As animações de rota usam `route-screen-enter` e `route-screen-exit` para menu, Free Duel, Deck e Configurações. A entrada de Configurações passa pelo estado de saída do menu; o botão de retorno espera o fade antes de desmontar a tela.

O menu circular usa transições de seleção e entrada da opção. O botão `Sair` tem uma variante vermelha. O login usa troca de etapa entre escolhas e formulário e mantém os três métodos de acesso alinhados.

Fluxos narrativos e efeitos específicos ficam em componentes e módulos de `src/ui/`, como `attackFx.ts`, `fusionFx.ts`, `equipFx.ts` e `eventFx.ts`. Diálogos usam `SimonIntro.tsx` com digitação progressiva e cenários desktop/mobile. `ArenaScenery.tsx` escolhe recursos de cenário por dispositivo.

### Movimento reduzido e efeitos

`settingsStore.ts` grava `effectsMode` e `reducedMotion`, aplica `data-effects` e `data-motion` no elemento `<html>` e expõe `shouldReduceMotion()`/`areEffectsDisabled()`.

Toda animação nova deve respeitar:

- `prefers-reduced-motion: reduce`;
- `html[data-motion="reduced"]`;
- `html[data-effects="reduced"]`;
- `html[data-effects="off"]`.

Timers precisam ser limpos no unmount. Efeitos dependentes de `animationend` precisam de timeout de fallback.

### Áudio

Não há uma camada de áudio implementada no código atual. Não existem ficheiros `.mp3`, `.wav`, `.ogg`, `.m4a` ou um serviço de áudio nos módulos de runtime. Uma futura implementação deve ser isolada da lógica do motor, respeitar as preferências de efeitos e possuir fallback silencioso para browsers que bloquearem autoplay.

### PWA

`vite.config.ts` usa `vite-plugin-pwa` com `registerType: 'autoUpdate'`. O manifest usa modo standalone, orientação livre e ícones em `public/icons/`. O service worker pré-armazena `js`, `css`, `html`, `ico`, `png`, `svg`, `webp`, `woff2` e `json` até 3 MiB. Imagens de cartas usam `CacheFirst` com 800 entradas e 30 dias.

Se uma imagem mudar mantendo o mesmo nome, altere o nome do cache ou versione o recurso para evitar que utilizadores antigos recebam a cópia em cache.

---

## 12. Vercel e Render

Não há `vercel.json`, `render.yaml`, Dockerfile ou API serverless no repositório. O deploy é configurado no painel dos serviços.

### Frontend na Vercel

1. Importe o repositório no projeto Vercel.
2. Use `npm install` para instalar dependências.
3. Use `npm run build` como build command.
4. Use `dist` como output directory.
5. Defina as variáveis públicas necessárias no ambiente de build:
   - `VITE_SUPABASE_URL`;
   - `VITE_SUPABASE_PUBLISHABLE_KEY`;
   - `VITE_PVP_WS_URL`, normalmente `wss://eclipse-pvp-server.onrender.com/ws`.
6. Faça novo deploy depois de alterar qualquer variável `VITE_*`, porque elas entram no bundle durante o build.
7. Não crie função, proxy ou rewrite de PvP na Vercel. O WebSocket pertence ao serviço Render.

O fallback HTTPS do cliente já aponta para o endpoint Render atual, mas definir `VITE_PVP_WS_URL` por ambiente torna a configuração explícita.

### Servidor PvP no Render

Crie um serviço Node persistente apontando para o mesmo repositório. Use:

- Build/preparação: instalar dependências e regenerar `server/pvp-server.cjs` quando o motor ou servidor mudar.
- Start command: `npm run pvp:server:standalone`.
- `PVP_SERVER_MODE=standalone`.
- `PVP_HOST=0.0.0.0`.
- `PORT` fornecida pelo Render. O servidor aceita também `PVP_PORT`.
- `PVP_GRACE_MS` opcional; padrão de 300000 ms.
- `PVP_HEARTBEAT_MS` opcional; padrão de 15000 ms.

O serviço expõe HTTP na raiz com um JSON de saúde contendo `ok`, `service`, `protocol`, `queue` e `rooms`. O endpoint WebSocket é `/ws` no mesmo host.

Use uma única réplica. As filas, salas e tokens ficam em memória. Escalar horizontalmente sem uma camada de coordenação quebrará o pareamento e a reconexão.

Depois do deploy do servidor, confirme a URL WebSocket e só então publique o frontend. O bundle do servidor precisa corresponder à versão do motor e do protocolo usada pelo frontend.

---

## 13. Diagnóstico

| Sintoma | Causa provável | Onde verificar |
| --- | --- | --- |
| Clique de carta não produz jogada | `RuleError` ou alvo inválido | `gameStore.error`, `tryAction()` e o módulo de `engine/` correspondente. |
| IA não termina | `stepOpponent()` sem ação ou exceção não tratada | `opponentAI.ts`, `decisionEngine.ts`; mantenha `end-turn` como saída. |
| Teste muda entre execuções | RNG não determinístico | Remova `Math.random()`/`Date.now()` do motor e use seed fixa. |
| Carta na coleção não entra no deck | Carta em `UNSUPPORTED` ou sem propriedade suficiente | `cardEffects.ts`, `validateCollectionDeck()` e `collectionStore.ts`. |
| Drop duplicado | Recompensa registrada mais de uma vez | `rewardAwarded`, `gameStore` e `engine/drops.ts`. |
| Drop de duelista errado | `opponentId`/origem incorretos | `DuelOrigin`, `startNewDuel()` e fluxo da vitória. |
| Tela presa em animação | `animationend` não disparou | Adicione fallback por timeout e cleanup; compare com `SpecialEventsScreen`. |
| Diálogo pós-duelo incorreto | Origem não definida | `ui/storyFlow.ts` e `duelOriginRef` em `App.tsx`. |
| PvP conectando eternamente | Render adormecido, URL errada ou endpoint indisponível | `VITE_PVP_WS_URL`, consola do browser e health check HTTP. |
| Ação PvP rejeitada | `baseRevision` antigo ou ação inválida | `duel.rejected`, snapshot mais recente e `server/authoritative-server.ts`. |
| PvP diferente do local | Bundle standalone desatualizado | Regenere `server/pvp-server.cjs` e redeploy do Render. |
| Tela online quebra ao ver carta oculta | Uso de `db.getCard(0)` | Use `db.findCard()` para cartas redigidas. |
| Oponente desaparece | Janela `PVP_GRACE_MS` expirou ou sala reiniciada | `disconnectGrace.ts`, logs do servidor e estado `duel.peer`. |
| CSS não muda | Regra sobrescrita em `controls.css` | DevTools, especificidade e ordem dos imports. |
| Utilizador vê versão antiga | Service worker | Recarregue, limpe o service worker e verifique o cache da carta. |
| `npm ci` falha | Lockfile não versionado | Use `npm install`. |
| Tipo do servidor falha sem aparecer no build | `server/` está fora do `tsconfig` | Execute `npm run pvp:server` ou teste de servidor. |
| JSON volta ao estado anterior | `data:build` regenerou os ficheiros | Edite `data-source/` e gere novamente. |
| Teste de markup falha após ajuste visual | Atributo/handler removido | Preserve `data-testid`, `aria-*` e callbacks ou atualize o teste conscientemente. |

Fluxo recomendado: reproduza o erro, isole-o num teste, corrija o menor módulo possível, execute o teste específico, execute a suíte inteira e rode `npm run build`.

---

## 14. Receitas de manutenção

### Implementar o efeito de uma carta

1. Confirme os dados em `src/data/cards.json` e a fonte em `data-source/`.
2. Adicione o efeito em `src/engine/cardEffects.ts`.
3. Se for uma categoria nova, trate-a em `gameEngine.ts` e nos tipos.
4. Remova o id de `UNSUPPORTED` apenas quando a regra estiver completa.
5. Atualize a IA se a carta puder ser usada pela máquina.
6. Teste alvo válido, alvo inválido, campo vazio e estado online.
7. Regenere `server/pvp-server.cjs`.

### Adicionar uma tela

1. Crie o componente em `src/components/`.
2. Adicione um valor a `OpeningStep` e um ramo em `App.tsx`.
3. Integre a opção ao `TitleScreen` ou ao fluxo correto.
4. Preserve transições, cleanup e `prefers-reduced-motion`.
5. Crie `data-testid` e testes de markup.
6. Verifique desktop, mobile retrato e mobile paisagem.

### Adicionar um duelista narrativo

1. Adicione dados de deck e drops em `data-source/` e rode `npm run data:build`.
2. Crie diálogos em `src/data/` e assets em `public/assets/`.
3. Integre `openingStep`, `DuelOrigin`, cenário e entrada em `App.tsx`.
4. Adicione progresso em `freeDuelProgress.ts` e card em `FreeDuelScreen.tsx`.
5. Cubra introdução, duelo, vitória, derrota, retorno e drop nos testes.

### Alterar uma regra base

Atualize a constante e todos os consumidores. Para LP, mão e deck, verifique `gameEngine.ts`, `deckManager.ts`, IA, dados do starter deck, editor, servidor PvP e testes de integração.

### Alterar o protocolo online

Edite tipos e parser em `online/protocol.ts`, cliente e servidor em conjunto. Suba `ONLINE_PROTOCOL_VERSION` para mudanças incompatíveis. Atualize testes de protocolo, reconexão, cartas ocultas e servidor. Regenere o bundle e faça deploy do Render antes do frontend.

### Alterar persistência

Mantenha sanitização, valores padrão e compatibilidade. Teste JSON inválido, chaves ausentes, deck inválido, conta nova, troca de conta e logout. Nunca deixe dados de uma conta sobreviverem ao `signOut()`.

---

## 15. Testes e checklist

### Testes

A configuração de testes fica em `vite.config.ts`: ambiente Node e ficheiros `src/tests/**/*.test.ts`. Não há jsdom; os testes de componentes verificam markup renderizado e contratos, não interação real no browser.

A suíte atual contém 42 ficheiros. Ela cobre motor, combate, fusões, rituais, drops, rank, dados, IA, cartas ocultas, deck editor, menu, autenticação, eventos, diálogos, efeitos, splash, paths de vitória, protocolo online, cliente, reconexão, iOS e servidor PvP.

Fixtures e helpers ficam em `src/tests/fixtures/` e `src/tests/helpers.ts`. Nomeie novos testes pela área e mantenha um comportamento por `it`.

### Antes do commit

- [ ] `npm run typecheck` sem erros.
- [ ] `npm test` verde.
- [ ] `npm run build` aprovado.
- [ ] Alterou motor, protocolo ou servidor? Bundle PvP regenerado.
- [ ] Alterou dados? `npm run data:build` executado e diff revisto.
- [ ] Alterou UI? Desktop, mobile retrato e paisagem verificados.
- [ ] Verificados `prefers-reduced-motion`, `data-motion` e `data-effects`.
- [ ] Persistência antiga continua sanitizada ou foi migrada.
- [ ] `data-testid`, `aria-*` e handlers preservados.
- [ ] Deploy do servidor precede deploy do frontend quando o protocolo mudou.
- [ ] Guia, README e `docs/ONLINE-PVP.md` atualizados quando a estrutura mudou.
- [ ] `git diff --check` limpo.

---

## 16. Problemas conhecidos e limites

- A campanha continua indisponível.
- O PvP não tem ranking nem autenticação própria. A identidade usada na fila é enviada pelo cliente.
- Filas, salas e sessões do PvP ficam em memória. Reiniciar o Render encerra partidas.
- O servidor é uma única réplica. Não há coordenação entre processos.
- `server/pvp-server.cjs` é um bundle versionado manualmente e pode divergir da fonte.
- `server/` não entra no `tsconfig.json` principal.
- O projeto não versiona lockfile.
- O bundle principal ultrapassa 500 kB após minificação. Code splitting pode ser avaliado para `DeckEditor`, `OnlinePvpScreen` e dados grandes.
- `src/index.css` concentra estilos de muitas telas e requer atenção à ordem dos imports.
- Nem todas as 722 cartas têm efeitos implementados.
- Não há sistema de áudio no runtime atual.
- Não há ficheiros `vercel.json`, `render.yaml`, Dockerfile ou migrations Supabase no repositório. Essas configurações ficam fora do código versionado.

---

## 17. Licenças e marcas

`data-source/ygofm-gamedata/LICENSE` aplica-se ao conjunto de dados indicado pelo próprio ficheiro. Não é uma licença geral para o código, marcas, imagens ou recursos de terceiros.

Yu-Gi-Oh! e Forbidden Memories pertencem aos respetivos titulares. Este é um projeto independente e não oficial. Verifique os termos aplicáveis antes de redistribuir código, dados, imagens ou marcas.

## 18. PvP Ranqueado (dez/2026)

Resumo operacional; detalhes completos em `docs/ONLINE-PVP.md` (seção "PvP Ranqueado").

- **Código**: regras e config central em `src/ranked/` (`rankConfig.ts` é o único lugar com valores de balanceamento); serviço/backend do servidor em `server/ranked/`; UI em `src/components/ranked/`; animação em `src/lib/rank-emblem/`; assets em `public/assets/ranked/`.
- **Banco**: `supabase/migrations/20261220000000_ranked_pvp.sql` (aditiva; aplicar no Supabase antes de ligar o modo).
- **Render**: definir `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (somente servidor) e regenerar `server/pvp-server.cjs` com `npx esbuild server/authoritative-server.ts --bundle --platform=node --format=cjs --external:node:* --outfile=server/pvp-server.cjs` sempre que o código do servidor mudar.
- **Ajustar balanceamento**: edite `RANKED_CONFIG`/`RANK_TIERS`; testes em `src/tests/rankedProgression.test.ts` cobrem as invariantes. Mudanças só valem para partidas futuras (o histórico guarda antes/depois).
- **Diagnóstico**: `GET /` do servidor mostra `rankedEnabled`. `RANKED_UNAVAILABLE` = faltam as variáveis; `INVALID_TOKEN` = sessão expirada.

## 19. Deck Shop (Stars)

O item **CARD SHOP** do menu abre a loja (`DeckShopScreen`). Saldo, catálogo, preços, proveniência das cartas e administração vivem no Supabase (`supabase/migrations/20261221000000_deck_shop.sql`) e só mudam por RPCs `SECURITY DEFINER`; um gatilho em `player_saves` impede o cliente de se dar cartas. Detalhes, modelo de segurança e operação em `docs/DECK-SHOP.md`.
