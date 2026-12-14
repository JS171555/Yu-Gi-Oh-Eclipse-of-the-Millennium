# Guia técnico — Yu-Gi-Oh! Eclipse of the Millennium

> Guia de referência para quem vai **alterar, corrigir ou estender** o projeto (pessoas ou agentes de IA).
> Leia a seção [Regras de ouro](#1-regras-de-ouro) antes de qualquer mudança e use o [Guia de diagnóstico](#12-guia-de-diagnóstico-de-erros) quando algo quebrar.
> Mantenha este arquivo atualizado no mesmo commit de qualquer mudança estrutural.

## Sumário

1. [Regras de ouro](#1-regras-de-ouro)
2. [Estado atual do produto](#2-estado-atual-do-produto)
3. [Stack, requisitos e comandos](#3-stack-requisitos-e-comandos)
4. [Arquitetura e mapa de diretórios](#4-arquitetura-e-mapa-de-diretórios)
5. [Fluxo de telas e narrativa](#5-fluxo-de-telas-e-narrativa)
6. [Motor de regras](#6-motor-de-regras)
7. [IA do oponente](#7-ia-do-oponente)
8. [Deck, coleção, drops e persistência](#8-deck-coleção-drops-e-persistência)
9. [Online PvP](#9-online-pvp)
10. [Dados e geração](#10-dados-e-geração)
11. [Interface, CSS, efeitos e PWA](#11-interface-css-efeitos-e-pwa)
12. [Guia de diagnóstico de erros](#12-guia-de-diagnóstico-de-erros)
13. [Receitas: como fazer alterações comuns](#13-receitas-como-fazer-alterações-comuns)
14. [Testes](#14-testes)
15. [Checklist antes do commit](#15-checklist-antes-do-commit)
16. [Dívidas técnicas e limites conhecidos](#16-dívidas-técnicas-e-limites-conhecidos)
17. [Licenças e marcas](#17-licenças-e-marcas)

---

## 1. Regras de ouro

1. **O motor é a única autoridade.** Toda jogada vira um `GameAction` e passa por `applyAction()`/`tryAction()` (via `gameStore.dispatch`). Componentes nunca alteram `GameState` diretamente.
2. **O motor é puro e determinístico.** Nada de `Math.random()`, `Date.now()`, DOM, `localStorage` ou imports de React dentro de `src/engine/`. Use o RNG de `src/utils/random.ts`. O mesmo código roda no navegador **e** no servidor PvP.
3. **Visual nunca desfaz regra.** Animações (`src/ui/*Fx.ts`, efeitos em componentes) podem falhar sem afetar uma ação já aceita. Todo efeito com timer precisa de fallback.
4. **Dados gerados não se editam à mão.** `src/data/*.json` é saída de `npm run data:build`. Edite `data-source/` ou `scripts/build-data.mjs`.
5. **A IA só vê informação pública.** Use `src/ai/observation.ts`; não amplie o estado com cartas ocultas para "ajudar" a IA.
6. **Preserve `data-testid`, `aria-*` e handlers.** Os testes de markup e os fluxos dependem deles.
7. **Mudou o motor? Regenere o bundle do servidor PvP** (`server/pvp-server.cjs`, ver [seção 9](#9-online-pvp)). Senão cliente e servidor divergem.
8. **Toda regra nova ou correção de bug ganha teste** em `src/tests/`, com seed fixa quando houver RNG.
9. **Salve compatível.** Mudou formato de algo persistido? Sanitize na leitura e migre o formato antigo (há precedentes em `collectionStore.ts` e `freeDuelProgress.ts`).

---

## 2. Estado atual do produto

Aplicação web (SPA + PWA) com duelo local contra IA, editor de deck, coleção persistida, eventos narrativos, Free Duel desbloqueável, tela de configurações e **Online PvP** via WebSocket com servidor autoritativo.

Menu principal (`src/components/TitleScreen.tsx`):

| Botão | `data-testid` | Destino |
| --- | --- | --- |
| DEMO | `menu-demo` | Introdução de Simon Muran → duelo demonstrativo |
| CAMPAIGN | `menu-campaign` | `COMING SOON` (só exibe aviso) |
| FREE DUEL | `menu-free-duel` | Duelistas liberados por vitórias |
| DECK | `menu-deck` | Editor de coleção/deck |
| ONLINE | `menu-online-mode` | `OnlinePvpScreen` (fila, pareamento, duelo remoto) |
| Configurações | `menu-settings` | `SettingsScreen` (efeitos e movimento) |
| Eventos (flutuante) | `menu-iona-gift` | `SpecialEventsScreen` — "A Maldição de Atlântida" |

Fluxo de história disponível:

1. Introdução e duelo contra Simon Muran (id 1).
2. Diálogo pós-duelo de Simon quando a partida veio da DEMO.
3. Diálogo do Guarda Real (id 41) e duelo correspondente.
4. Evento de Iona (id 40): introdução, duelo, transformação e diálogo de libertação.
5. Registro local das vitórias e desbloqueio no Free Duel.

Contas e sincronização: `src/store/authStore.ts` coordena a sessão Supabase, o merge do save local/remoto e o modo convidado. Após a splash, `App.tsx` abre `AuthPanel` antes do menu com login, cadastro, Google, recuperação/alteração de senha e a opção **Jogar como convidado**. Em Configurações, convidados veem apenas **Salvar dados com Google** para vincular o save local. A tabela `public.player_saves` usa RLS por `auth.uid()`; o cliente nunca recebe chave de serviço. Campanha completa continua não implementada.

---

## 3. Stack, requisitos e comandos

React 19 · TypeScript 5.9 (strict) · Vite 7 · Zustand 5 · Tailwind CSS 4 (plugin Vite) · GSAP · lucide-react · Vitest 3 · vite-plugin-pwa · `ws` + `tsx` (servidor PvP).

**Requisitos:** Node.js 20+ e npm. O projeto **não versiona lockfile** (`package-lock.json` está no `.gitignore`), então use `npm install` — `npm ci` não funciona em clone limpo. Se precisar de builds reproduzíveis, remova a linha do `.gitignore` e versione o lockfile.

```bash
npm install
npm run dev            # http://localhost:5173
npm run pvp:server     # opcional: servidor PvP local em ws://127.0.0.1:8787/ws
```

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento Vite. |
| `npm run typecheck` | `tsc --noEmit` (só cobre `src/`, ver nota abaixo). |
| `npm test` | Vitest uma vez. |
| `npm run test:watch` | Vitest em modo observação. |
| `npx vitest run src/tests/fusion.test.ts` | Roda um único arquivo de teste. |
| `npm run build` | Typecheck + build de produção em `dist/`. |
| `npm run preview` | Serve o `dist/` localmente (necessário para testar PWA). |
| `npm run data:build` | Regenera `src/data/*.json` a partir de `data-source/`. |
| `npm run pvp:server` | Servidor PvP a partir do TypeScript (`tsx`), para desenvolvimento. |
| `npm run pvp:server:standalone` | Servidor PvP a partir do bundle `server/pvp-server.cjs` (produção/Render). |

**Nota:** `tsconfig.json` inclui apenas `src`. `server/authoritative-server.ts` não é checado por `npm run typecheck`; erros nele só aparecem ao rodar `npm run pvp:server` ou o esbuild.

Suíte atual: **34 arquivos de teste** em `src/tests/`. O build emite aviso de bundle acima de 500 kB (não bloqueante).

---

## 4. Arquitetura e mapa de diretórios

```text
                 ┌──────────────────────── navegador ────────────────────────┐
 Componentes ──► ui/actions.ts ──► store/gameStore.ts ──► engine/gameEngine.ts │
   (React)        (monta GameAction)   │   dispatch/stepOpponent   (regras puras)│
      ▲                                ├──► ai/opponentAI.ts (turno da IA)     │
      │ lê estado                      ├──► engine/drops.ts → collectionStore │
      └──── ui/uiStore.ts (seleção, prévias, fx, log)                         │
                                       └──► online/onlineClient.ts ──WebSocket─┼──► server/authoritative-server.ts
                 └────────────────────────────────────────────────────────────┘        (mesmo engine, autoridade)
```

Separação de estados (Zustand):

- `store/gameStore.ts` — `GameState` da partida, `prevGame`, `lastEvents`, `error`, recompensa (`lastReward`, `rewardAwarded`) e todo o estado online (`online`, `onlineStatus`, `onlineRevision`, `onlineRoomId`, `onlineSeat`, revanche).
- `ui/uiStore.ts` — estado **só visual**: seleção, foco, prévias de fusão/invocação, alvos, painel, mensagens, log, números flutuantes, animações.
- `store/collectionStore.ts` — coleção, histórico de drops, deck ativo e rascunho.
- `store/settingsStore.ts` — `effectsMode` (`full`/`reduced`/`off`) e `reducedMotion`; aplica `data-effects` e `data-motion` no `<html>`.

### Mapa de diretórios

| Caminho | Conteúdo |
| --- | --- |
| `src/main.tsx` | Entrada. Importa `index.css` → `duel-field.css` → `controls.css` (**ordem importa**: `controls.css` é a camada final). |
| `src/App.tsx` | "Roteador" por estado (`openingStep`) e orquestração do fluxo de história. |
| `src/components/` | Telas e componentes (menu, arena, cartas, diálogos, eventos, deck, online, resultado, efeitos). |
| `src/engine/` | Regras determinísticas do duelo. |
| `src/ai/` | Observação filtrada, heurísticas, decisão e execução da IA. |
| `src/online/` | Protocolo PvP, cliente WebSocket e janela de reconexão. |
| `src/store/` | Stores Zustand de partida, coleção e configurações. |
| `src/ui/` | Despacho de ações, labels, ícones, efeitos visuais, progresso do Free Duel, fluxo de história, nome PvP. |
| `src/types/` | Contratos: `card.ts`, `field.ts`, `game.ts`, `player.ts`. |
| `src/data/` | JSONs gerados, diálogos (`*Intro.ts`) e índice `index.ts`. |
| `src/utils/` | `random.ts` (LCG 32 bits), `shuffle.ts`. |
| `src/tests/` | Testes Vitest + `fixtures/` + `helpers.ts`. |
| `server/` | `authoritative-server.ts` (fonte) e `pvp-server.cjs` (bundle gerado, ~5 mil linhas — não editar). |
| `scripts/build-data.mjs` | Normalização e validação de dados. |
| `data-source/` | Dados brutos (`ygofm-gamedata/`) e `app/starter-deck.json`. |
| `public/cards/` | 722 imagens `<id>.jpg`. |
| `public/assets/` | Cenários, menu, retratos, intro, eventos, efeitos, texturas de terreno, fundos online. |
| `public/icons/` | Ícones PWA (192, 512, maskable). |
| `docs/ONLINE-PVP.md` | Detalhes de deploy e protocolo do PvP. |
| `dist/` | Saída do build — não editar. |

---

## 5. Fluxo de telas e narrativa

`App.tsx` usa `openingStep`:

```text
splash → menu ─┬─ settings
               ├─ deck
               ├─ free-duel ──────────────► duelo
               ├─ online ─────────────────► duelo online
               ├─ special-events → iona-intro → duelo → (transformação) → iona-post-duel
               └─ simon → duelo → simon-post-duel → royal-guard-dialogue → duelo
```

Quando existe `game` no `gameStore`, `App` renderiza `DuelEntry` (apresentação) e depois `Arena`, que passa pelas fases visuais `field` → `scene` → `lp`. Essas fases não alteram regras.

- **Origem do duelo** (`ui/storyFlow.ts`, tipo `DuelOrigin`): decide se a vitória abre diálogo pós-duelo, transformação de Iona ou volta para menu/Free Duel. Ao criar um novo caminho de entrada para duelo, **defina a origem**, senão o pós-duelo errado é exibido.
- **Diálogos:** `SimonIntro.tsx` é compartilhado por Simon, Iona e Guarda Real. Linhas em `data/simonIntro.ts`, `data/ionaIntro.ts`, `data/royalGuardIntro.ts`. Avanço por clique/teclado, digitação progressiva, arte com `object-fit: contain`.
- **Cenários:** `ArenaScenery.tsx` (versões desktop/mobile por personagem).
- **DEMO:** `SimonIntro` com `cinematicEntry` (2,3 s; imediato com `prefers-reduced-motion`).
- **Eventos:** `SpecialEventsScreen.tsx` usa transição `special-event-red-suspense` com fallback por timer.
- **Temporizadores do pós-duelo** em `App.tsx`: `SIMON_RESULT_HOLD_MS`, `IONA_RESULT_HOLD_MS`, `POST_DUEL_TRANSITION_SWAP_MS`, `POST_DUEL_TRANSITION_FALLBACK_MS`. Limpe todos os timers ao desmontar/trocar de tela.

---

## 6. Motor de regras

Fachada: `src/engine/gameEngine.ts`.

| Função | Papel |
| --- | --- |
| `createGame({ seed, playerDeck, duelistId })` | Prepara decks, mãos iniciais, 8000 LP (`STARTING_LP`), jogador ativo no turno 1. |
| `previewChain()` | Valida combinação sem alterar estado. |
| `evaluateChain()` | Resolve cadeia de fusão/equipamento sem mutar. |
| `applyAction(state, action)` | Valida e aplica; retorna novo estado + `GameEvent[]`; lança `RuleError`. |
| `tryAction()` | Converte `RuleError` em resultado exibível pela UI. |

O estado é clonado antes de cada ação. RNG: LCG de 32 bits (`rngSeed`/`rngDelta` dentro do `GameState`) — reproduzível dado o seed.

**Contratos (`types/game.ts`):** `GameState`, `GameAction` (jogar carta/cadeia, ativar baixada, mudar posição, atacar, encerrar turno), `GameEvent`, `DuelStats` (usado no rank), `RuleError`, `Phase` (`main`/`battle`/`ended`), `WinReason` (`life-points`/`deck-out`/`exodia`).

**Regras base:** mão de 5 (`PLAYER_HAND_SIZE`), sem ataque no turno 1, uma jogada principal por turno (`hasPlayed`), ativar cartas baixadas sem limite por turno.

| Módulo | Responsabilidade |
| --- | --- |
| `battleRules.ts` | Ataques, dano, ataque direto, confronto de posições. |
| `fieldEngine.ts` | Zonas, stats efetivos, terreno, destruição. |
| `fusionEngine.ts` | Fusões (tenta `(a,b)` e depois `(b,a)`), equipamentos, cadeias. |
| `cardEffects.ts` | `MAGIC_EFFECTS`, `TRAP_EFFECTS`, `UNSUPPORTED`, `isSupported()`, Swords of Revealing Light. |
| `turnManager.ts` | Compra, turnos, LP, Exodia, fim de turno, bloqueio de ataque. |
| `deckManager.ts` | `DECK_SIZE = 40`, `MAX_COPIES = 3`, `validateDeck`, preparação e embaralhamento. |
| `duelRank.ts` | Rank 0–101 → faixas POW/TEC. |
| `drops.ts` | Sorteio determinístico da recompensa. |
| `guardianStars.ts` | Relações entre estrelas guardiãs. |
| `queries.ts` | Consultas derivadas para motor e UI. |
| `ritualMaterials.ts` | Validação e resolução de materiais de ritual. |

Valores de referência: terreno +500 aos tipos beneficiados; equipamento = níveis de 500 (Megamorph = 2 níveis). Cartas sem efeito confirmado ficam em `UNSUPPORTED` e **não podem entrar em decks** (editor, `validateCollectionDeck()` e servidor PvP recusam).

---

## 7. IA do oponente

- `ai/observation.ts` — projeção filtrada do estado (sem cartas ocultas do jogador).
- `ai/strategy.ts` — heurísticas (letalidade, trocas, risco de armadilha).
- `ai/decisionEngine.ts` — gera e pontua jogadas simulando invocação, fusão, ritual, equipamento, magia, remoção e terreno.
- `ai/opponentAI.ts` — `stepAI` (uma ação, para animar) e `playAITurn` (turno inteiro).

A IA passa pelo mesmo motor. `gameStore.stepOpponent()` deve manter: tratamento de `RuleError`, guarda contra chamada fora do turno da IA, após `winner` definido e **em partidas online** (no PvP não há IA).

---

## 8. Deck, coleção, drops e persistência

**Deck:** exatamente 40 cartas, máx. 3 cópias, apenas cartas possuídas e suportadas. `gameStore.startGame` cai para `db.starterDeck` se o deck salvo estiver inválido.

**Editor (`DeckEditor.tsx`):** rascunho em memória; só persiste/promove quando válido; bloqueia saída com deck inválido. Abas Drops/Todas e ordenação por número, nome ou ATK (sem busca). Desktop: deck à esquerda; mobile retrato: coleção em cima; paisagem baixa: duas colunas.

**Drops/rank:** uma carta por vitória, sorteada dos pools `SAPow`/`BCD`/`SATec` (soma 2048) do `opponentId` da partida. `rewardAwarded` é marcado **antes** do registro para evitar duplicação. Falha no sorteio não invalida a vitória (erro vai ao console). **Nunca** use o pool de Simon como fallback para outro duelista. Partidas online não concedem drop.

### Chaves de `localStorage`

| Chave | Dono | Conteúdo |
| --- | --- | --- |
| `yugioh-eclipse:collection:v1` | `collectionStore.ts` | `owned`, `drops`, `deck`, `draftDeck` |
| `eclipse-millennium:simon-defeated` / `-defeat-count` | `freeDuelProgress.ts` | Progresso de Simon |
| `eclipse-millennium:iona-defeated` / `-defeat-count` | `freeDuelProgress.ts` | Progresso de Iona |
| `eclipse-millennium:royal-guard-defeated` / `-defeat-count` | `freeDuelProgress.ts` | Progresso do Guarda Real |
| `eclipse:settings` | `settingsStore.ts` | `effectsMode`, `reducedMotion` |
| `eclipse:pvp-name` | `ui/pvpStorage.ts` | Nome exibido no PvP |

Toda leitura é sanitizada (JSON inválido → padrão). Para "resetar" o jogo durante testes manuais: DevTools → Application → Local Storage → apagar essas chaves.

---

## 9. Online PvP

Detalhes de deploy em [`docs/ONLINE-PVP.md`](docs/ONLINE-PVP.md). Resumo:

- **Frontend** (Vercel, estático) ↔ **Servidor** (Render, Node persistente) via WebSocket em `/ws`.
- Endpoint do cliente (`online/onlineClient.ts`): `VITE_PVP_WS_URL` → senão `wss://eclipse-pvp-server.onrender.com/ws` em HTTPS → senão `ws://127.0.0.1:8787/ws`. Variáveis `VITE_` entram no bundle no build: mudou, precisa novo deploy.
- **Servidor** (`server/authoritative-server.ts`): importa `createGame`/`applyAction`/`validateDeck` do próprio `src/`. Fila FIFO, salas em memória (uma réplica só; reiniciar derruba duelos), heartbeat 10 s, reconexão por token em até 30 s (`GRACE_MS`), ações idempotentes por `actionId`, controle de concorrência por `baseRevision`, revanche com aceite duplo.
- **Perspectiva:** o servidor envia a cada assento seu próprio ponto de vista (`redactForSeat` oculta mão/deck do oponente; `remapEvents` inverte `player`/`opponent` para o segundo assento).
- **Protocolo** (`online/protocol.ts`, versão `eclipse-pvp-v1`, mensagens ≤ 64 KiB). Cliente: `queue.join`, `queue.cancel`, `session.leave`, `session.resume`, `duel.action`, `duel.rematch`. Servidor: `queue.waiting`, `duel.found`, `duel.snapshot`, `duel.rejected`, `duel.peer`, `duel.rematch`, `duel.result`, `error`.
- **Variáveis do servidor:** `PORT`/`PVP_PORT` (padrão 8787), `PVP_HOST` (padrão `0.0.0.0`), `PVP_SERVER_MODE=standalone` em produção.

### Regenerar o bundle após mudar motor, protocolo ou servidor

```bash
npx esbuild server/authoritative-server.ts --bundle --platform=node --format=cjs --external:node:* --outfile=server/pvp-server.cjs
```

Commite o `pvp-server.cjs` regenerado junto com a mudança. Se alterar o formato de mensagens de forma incompatível, **suba `ONLINE_PROTOCOL_VERSION`** — o servidor recusa clientes com versão diferente.

### Testar PvP localmente

1. `npm run pvp:server` em um terminal; `npm run dev` em outro.
2. Abra duas janelas (uma anônima, para ter `localStorage` separado) e entre em ONLINE nas duas.
3. Para testar reconexão, recarregue uma das abas durante o duelo (< 30 s).

---

## 10. Dados e geração

| Recurso | Quantidade |
| --- | ---: |
| Cartas | 722 |
| Entradas de fusão | 25.146 |
| Cartas de equipamento | 34 |
| Rituais | 24 |
| Duelistas / pools de deck / pools de drop | 41 |
| Deck inicial | 40 |

`src/data/index.ts` expõe `db` (`getCard`, duelistas, decks, drops, fusão exata, equipamento, ritual) e as constantes `IONA_DUELIST_ID = 40` e `ROYAL_GUARD_DUELIST_ID = 41`. `db.getCard()` **lança erro** para id inexistente — use isso a seu favor em testes.

`scripts/build-data.mjs` lê `data-source/ygofm-gamedata/`, normaliza e sobrescreve `src/data/`. Valida 722 cartas, referências de fusão/equipamento/ritual, pools somando 2048 e deck inicial de 40.

```bash
npm run data:build
git diff --stat -- src/data
npm test
```

---

## 11. Interface, CSS, efeitos e PWA

- `src/index.css` (~3,9 mil linhas): layout geral, menu e telas narrativas. `src/duel-field.css`: tabuleiro. `src/controls.css`: camada final de botões, abas, cartas, painéis, LP e resultado. Antes de criar regra nova, procure a existente com `grep` para não duplicar seletores.
- Cartas: `/cards/<id>.jpg`; verso: `/assets/verso.webp`. Caminhos são absolutos — a hospedagem deve servir na raiz `/`.
- Efeitos visuais em `src/ui/` (`attackFx`, `fusionFx`, `equipFx`, `eventFx`) e componentes `RaigekiLightningEffect`, `SwordsOfRevealingLightEffect`, `IonaTransformation`.
- **Configurações de efeito:** respeite `html[data-effects="reduced|off"]` e `html[data-motion="reduced"]` além de `prefers-reduced-motion` em qualquer animação nova.
- **PWA:** `registerType: 'autoUpdate'`; precache de `js, css, html, ico, png, svg, webp, woff2, json` até 3 MiB; imagens de carta em `CacheFirst` (cache `eclipse-of-the-millennium-card-images-v1`, 800 entradas, 30 dias). Ao trocar uma imagem de carta mantendo o nome, usuários antigos verão a versão em cache — troque o nome do cache (`-v2`) para invalidar.

---

## 12. Guia de diagnóstico de erros

| Sintoma | Causa provável | Onde olhar / como corrigir |
| --- | --- | --- |
| Clique numa carta não faz nada / mensagem de erro de regra | `RuleError` lançado pelo motor | `gameStore.error`; reproduza com `tryAction` num teste e confira a validação no módulo de `engine/`. |
| IA trava ou não termina o turno | `stepOpponent` retornou `null` repetidamente ou exceção não tratada | `ai/opponentAI.ts`, `ai/decisionEngine.ts`; garanta que sempre exista a ação `end-turn` como saída. |
| Duelo diferente a cada execução do teste | Uso de RNG não determinístico | Procure `Math.random`/`Date.now` em `engine/`/`ai/`; use `createRng` e seed fixa. |
| Carta aparece na coleção mas não entra no deck | Está em `UNSUPPORTED` | Implemente o efeito em `cardEffects.ts` + teste, depois remova de `UNSUPPORTED`. |
| Drop duplicado ou de outro duelista | `rewardAwarded` ou `opponentId` incorreto | `gameStore` (fluxo de vitória) e `engine/drops.ts`. |
| Tela presa após transição/animação | Evento `animationend` não disparou | Adicione fallback por `setTimeout` e limpe no `useEffect` cleanup (ver `SpecialEventsScreen`). |
| Diálogo pós-duelo errado | `DuelOrigin` não definido ou errado | `ui/storyFlow.ts` e chamadas de `startNewDuel` em `App.tsx`. |
| Online: "conectando" eterno | Servidor fora do ar / URL errada / cold start do Render (plano gratuito leva ~30–60 s) | Console do navegador (WebSocket); confira `VITE_PVP_WS_URL`; acesse o serviço no Render. |
| Online: ações rejeitadas (`duel.rejected`) | `baseRevision` desatualizado ou ação inválida | Cliente deve aplicar o snapshot mais recente; veja o `code` da rejeição. |
| Online: comportamento diferente do local | Bundle `pvp-server.cjs` desatualizado | Regenere com esbuild ([seção 9](#9-online-pvp)) e redeploy no Render. |
| Online: tela de um jogador fica preta e não volta | Componente chamou `db.getCard(0)` numa carta oculta do oponente (o servidor redige cartas viradas para baixo com `cardId: 0`); o erro desmonta o React | Nunca consulte o catálogo para cartas ocultas do oponente (ver `SpellSlot.tsx` e `onlineHiddenSpell.test.ts`). |
| Online: oponente "some" e sala fecha | Passou da janela de 30 s | `online/disconnectGrace.ts`, `GRACE_MS` no servidor. |
| Mudança de CSS não aparece | Regra sobrescrita por `controls.css` (carregado por último) ou especificidade | Inspecione no DevTools; ajuste no arquivo da camada correta. |
| Usuário vê versão antiga após deploy | Service worker em cache | Recarregar duas vezes ou DevTools → Application → Service Workers → Unregister. |
| `npm ci` falha | Sem lockfile versionado | Use `npm install`. |
| Erro de tipo só no servidor | `server/` fora do `tsconfig` | `npx tsc --noEmit server/authoritative-server.ts --module esnext --moduleResolution bundler --allowImportingTsExtensions --target es2022 --skipLibCheck` ou rode `npm run pvp:server`. |
| JSON de dados "voltou" após editar | Foi regenerado por `data:build` | Edite `data-source/` ou o script. |
| Teste de markup falha após mudança visual | `data-testid`/classe esperada removida | Restaure o atributo ou atualize o teste conscientemente. |

**Fluxo de depuração recomendado:** reproduza → isole num teste (`src/tests/helpers.ts` monta estados) → corrija no menor módulo possível → rode o arquivo de teste → rode a suíte completa → `npm run build`.

---

## 13. Receitas: como fazer alterações comuns

### Implementar o efeito de uma carta
1. Leia a descrição em `src/data/cards.json` (ou `db.getCard(id)`).
2. Adicione a entrada em `MAGIC_EFFECTS` ou `TRAP_EFFECTS` (`cardEffects.ts`), reaproveitando um tipo de efeito existente quando possível; se for um tipo novo, trate-o em `gameEngine.ts`.
3. Remova o id de `UNSUPPORTED`.
4. Se a IA puder usá-la, ensine `decisionEngine.ts`/`strategy.ts`.
5. Teste: ativação válida, alvo inválido, interação com campo vazio.
6. Regenere o bundle PvP.

### Adicionar um duelista narrativo
1. Garanta dados (deck/drop pools) em `data-source/` e rode `data:build`; adicione a constante de id em `data/index.ts`.
2. Crie `src/data/<nome>Intro.ts` com as falas e retrato/cenário em `public/assets/` + `ArenaScenery.tsx`.
3. Novo `openingStep` e transições em `App.tsx`; nova `DuelOrigin` em `ui/storyFlow.ts`.
4. Progresso em `ui/freeDuelProgress.ts` (chaves `eclipse-millennium:<id>-defeated`/`-defeat-count`) e card em `FreeDuelScreen.tsx`.
5. Testes de fluxo (veja `storyFlow.test.ts`, `royalGuardIntro.test.ts`).

### Adicionar uma tela
1. Componente em `src/components/`.
2. Novo valor em `OpeningStep` e ramo de render em `App.tsx`.
3. Botão no menu com `data-testid` próprio; teste em `menu.test.ts`.

### Mudar uma regra base (LP, tamanho da mão, deck)
Constantes em `gameEngine.ts` (`STARTING_LP`, `PLAYER_HAND_SIZE`) e `deckManager.ts` (`DECK_SIZE`, `MAX_COPIES`). Atualize testes, validação do starter deck em `build-data.mjs`, a IA (cálculos de letalidade) e o bundle PvP.

### Mudar o protocolo online
Edite `online/protocol.ts` (tipos + `parseClientMessage`), servidor e cliente juntos; suba `ONLINE_PROTOCOL_VERSION` se incompatível; atualize `online.test.ts`/`onlineClient.test.ts`; regenere o bundle; faça deploy do servidor **antes** do frontend.

---

## 14. Testes

- Config em `vite.config.ts` (`environment: 'node'`, `src/tests/**/*.test.ts`). Não há DOM (jsdom): testes de componente verificam markup renderizado/estrutura, não interação real.
- `src/tests/helpers.ts` cria estados base; `src/tests/fixtures/` tem estados de duelistas (`heishin1`, `villager1`, `villager3`).
- Áreas cobertas: motor, combate, fusões, rituais, drops, rank, dados, IA, consultas, deck editor, menu, eventos, diálogos, efeitos visuais, caminhos de vitória, Free Duel, online (protocolo, cliente, reconexão), splash, compatibilidade de navegador.
- Convenções: um comportamento por `it`; valores concretos nas asserções; seed fixa quando houver RNG; nomeie o arquivo pela área (`<area>.test.ts`).

---

## 15. Checklist antes do commit

- [ ] `npm run typecheck` sem erros
- [ ] `npm test` verde
- [ ] `npm run build` OK
- [ ] Mudou `src/engine/`, `src/online/` ou `server/`? → `pvp-server.cjs` regenerado
- [ ] Mudou dados? → `npm run data:build` e `git diff -- src/data` revisado
- [ ] Mudou visual? → testado em desktop e mobile (retrato e paisagem), com e sem conteúdo desbloqueado, com efeitos reduzidos
- [ ] Mudou persistência? → migração/sanitização do formato antigo
- [ ] `data-testid`/acessibilidade preservados
- [ ] Este guia, `README.md` e `docs/ONLINE-PVP.md` atualizados se a estrutura mudou

---

## 16. Dívidas técnicas e limites conhecidos

- Campanha não implementada (botão `COMING SOON`).
- Progresso e coleção apenas locais (sem conta/sincronização).
- PvP: estado em memória, réplica única, sem ranking/autenticação; reinício do servidor encerra duelos.
- `server/pvp-server.cjs` é um bundle versionado manualmente — risco de ficar dessincronizado com o motor. Sugestão: gerar no build do Render (`npx esbuild ... && node server/pvp-server.cjs`) e removê-lo do repositório.
- `server/` não é coberto pelo `tsconfig` / `npm run typecheck`.
- Sem lockfile versionado (instalações não reproduzíveis).
- Bundle principal > 500 kB: candidatos a code splitting são `fusions.json` (~3 MB na fonte) e telas pouco usadas (`DeckEditor`, `OnlinePvpScreen`) via `React.lazy`.
- `src/index.css` muito grande (~3,9 mil linhas): considerar dividir por tela.
- Nem todas as cartas do catálogo têm efeito (ver `UNSUPPORTED`).
- `README.md` ainda descreve o modo online como indisponível e o comando `git clone` aponta para `Yu-Gi-Oh_Project`; deve ser atualizado.

---

## 17. Licenças e marcas

`data-source/ygofm-gamedata/LICENSE` (MIT, sg4e) cobre apenas o conjunto de dados normalizado — não o código, marcas, imagens ou demais recursos. Mantenha-a em qualquer redistribuição desses dados.

Yu-Gi-Oh! e Forbidden Memories são propriedades de seus respectivos titulares. Projeto independente, não oficial. Revise os termos antes de redistribuir código, dados, imagens ou marcas.
