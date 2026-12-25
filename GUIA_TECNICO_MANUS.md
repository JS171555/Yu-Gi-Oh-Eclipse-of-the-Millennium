# Guia técnico — Yu-Gi-Oh! Eclipse of the Millennium

Guia para **qualquer pessoa ou IA** que vá alterar, corrigir ou estender o projeto. Ele descreve o código que está no repositório. Quando uma regra daqui conflitar com o código, **o código vence**: confirme no ficheiro e corrija este guia no mesmo commit.

> **Leitura mínima (2 minutos):** seções 1, 2 e 3. Depois use a seção 4 ("Quero mexer em… → vá para…") como índice e abra só o que a tarefa pedir.

## Sumário

1. [Resumo em 60 segundos](#1-resumo-em-60-segundos)
2. [Regras de ouro (invariantes)](#2-regras-de-ouro-invariantes)
3. [Como trabalhar: fluxo e verificação](#3-como-trabalhar-fluxo-e-verificação)
4. [Quero mexer em… → vá para…](#4-quero-mexer-em--vá-para)
5. [Stack, requisitos, comandos e variáveis de ambiente](#5-stack-requisitos-comandos-e-variáveis-de-ambiente)
6. [Arquitetura e organização dos ficheiros](#6-arquitetura-e-organização-dos-ficheiros)
7. [Fluxo da aplicação e telas](#7-fluxo-da-aplicação-e-telas)
8. [Motor de duelo](#8-motor-de-duelo)
9. [IA, deck, coleção e recompensas](#9-ia-deck-coleção-e-recompensas)
10. [Autenticação, sincronização e persistência local](#10-autenticação-sincronização-e-persistência-local)
11. [Supabase: migrações, RPCs e segurança](#11-supabase-migrações-rpcs-e-segurança)
12. [Sistemas de produto: Shop, Ranqueado, Amigos, Perfil, Presente, Eventos, Legal](#12-sistemas-de-produto)
13. [Online PvP e WebSocket](#13-online-pvp-e-websocket)
14. [Dados gerados e cartas de expansão](#14-dados-gerados-e-cartas-de-expansão)
15. [Interface: CSS, sistema visual, animações, PWA](#15-interface-css-sistema-visual-animações-pwa)
16. [Deploy: Vercel, Render e Supabase](#16-deploy-vercel-render-e-supabase)
17. [Diagnóstico de problemas](#17-diagnóstico-de-problemas)
18. [Receitas de manutenção](#18-receitas-de-manutenção)
19. [Testes e verificação visual](#19-testes-e-verificação-visual)
20. [Checklist antes do commit](#20-checklist-antes-do-commit)
21. [Armadilhas já encontradas](#21-armadilhas-já-encontradas)
22. [Problemas conhecidos e limites](#22-problemas-conhecidos-e-limites)
23. [Glossário](#23-glossário)
24. [Licenças e marcas](#24-licenças-e-marcas)

---

## 1. Resumo em 60 segundos

**O que é:** jogo de duelos de cartas no navegador (React 19 + TypeScript + Vite), inspirado em *Forbidden Memories*. PWA. Interface em português.

**Três camadas:**

| Camada | Onde roda | Onde vive o código |
| --- | --- | --- |
| **Frontend** (SPA) | Navegador (deploy na Vercel) | `src/` |
| **Servidor PvP** (WebSocket, autoritativo) | Render, Node, **1 réplica**, em memória | `server/` (fonte TS) → `server/pvp-server.cjs` (bundle versionado) |
| **Banco/Auth** | Supabase (Postgres + RLS + RPCs `SECURITY DEFINER`) | `supabase/migrations/*.sql` (**aplicadas à mão**) |

**Ideias centrais:**

1. O **motor de duelo** (`src/engine/`) é puro e determinístico. É o mesmo código no duelo local, na IA e no servidor PvP.
2. Tudo que envolve **dinheiro (Stars), cartas obtidas, ranking, amizades e presentes** é decidido **no banco/servidor**, nunca no cliente. O cliente só chama RPCs e mostra o resultado.
3. O estado global do frontend fica em **Zustand** (`src/store/`, `src/shop/`, `src/friends/`, `src/ranked/`, `src/gift/`).
4. Navegação por **estado** (`openingStep` em `src/App.tsx`), não por rotas de URL.
5. CSS global em vários ficheiros com **ordem de import importante** (seção 15).

**Comandos que você mais vai usar:**

```bash
npm install                 # não há package-lock; não use npm ci
npm run dev                 # frontend em http://localhost:5173
npx tsc --noEmit            # typecheck (src/ apenas)
npx vitest run              # toda a suíte (node, sem jsdom)
npx vite build              # build real: ÚNICO que pega CSS quebrado
npm run pvp:server          # servidor PvP local (porta 8787)
```

---

## 2. Regras de ouro (invariantes)

### Motor e jogo

1. **O motor é a autoridade da partida.** Toda jogada é um `GameAction` que passa por `gameStore.dispatch`, `applyAction()` ou `tryAction()`. Componentes React **não** alteram `GameState`.
2. **O motor é puro e determinístico.** Em `src/engine/` não use React, DOM, `localStorage`, `Date.now()` nem `Math.random()`. Use o RNG de `src/utils/random.ts` e preserve o seed no estado.
3. **O mesmo motor roda no PvP.** Mudou `src/engine/`, `src/types/`, `src/online/`, `src/data/` (cartas/drops) ou `server/` → **regenere `server/pvp-server.cjs`** (seção 13) e faça redeploy no Render.
4. **A apresentação não decide regras.** Animações, timers e `animationend` precisam de fallback por timeout e de cleanup. Uma animação interrompida não pode desfazer uma ação já aceita.
5. **A IA vê só informação pública** (`src/ai/observation.ts`).
6. **Dados derivados não se editam à mão** (`src/data/*.json` gerados). Edite `data-source/` ou `scripts/build-data.mjs` e rode `npm run data:build`. Exceção documentada: `src/data/drops.json` do duelista 42 (Dartz) é editado diretamente, junto com a migração correspondente.

### Segurança e dados do jogador

7. **Nunca confie no cliente** para: preço, saldo de Stars, posse de carta, elegibilidade de presente, XP/ranking, relações de amizade, quem é participante de um desafio. O cliente envia a **intenção**; o servidor/banco valida e devolve o resultado.
8. **Nunca exponha chave de serviço no frontend.** Só `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` vão no bundle. `SUPABASE_SERVICE_ROLE_KEY`/`SUPABASE_SECRET_KEY` existem **apenas no Render**.
9. **`localStorage` não é fonte da verdade** para progressão ranqueada, loja, amizades ou presente. Ele é cache/preferência local.
10. **Não use IDs de autenticação (`auth.uid()`) como identificador público.** O ID público de amigos é `public_id`. Nunca devolva `user_id` ou e-mail de outro jogador.
11. **Operações de dinheiro/inventário/presente são atômicas e idempotentes** (RPCs únicas, `request_id`/chave de idempotência, `on conflict`). Compra/venda/resgate processados duas vezes não podem duplicar efeito.
12. **Migrações são aditivas e idempotentes.** Não faça `drop`/`truncate`/`delete` destrutivo em tabelas existentes. Quem aplica as migrações é a pessoa responsável, manualmente, no Supabase.
13. **Trocar de conta limpa tudo da anterior** (coleção, progresso, nome PvP, estado de loja/amigos/ranked). Teste troca de conta e logout.
14. **PvP normal não rende XP ranqueado** e continua funcionando sem Supabase/ranqueado.

### Interface

15. **Preserve contratos de UI:** `data-testid`, `aria-*` e nomes de callbacks são usados por testes e fluxos.
16. **Toda animação nova respeita movimento reduzido** (`prefers-reduced-motion`, `html[data-motion="reduced"]`, `data-effects`), limpa timers no unmount e tem fallback.
17. **Nada de arte/asset inventado.** Não gere imagens substitutas de cartas ou personagens; use os assets fornecidos. Não invente IDs de carta nem fusões.

---

## 3. Como trabalhar: fluxo e verificação

### Fluxo recomendado (vale para pessoas e IAs)

1. **Entenda antes de mudar.** Localize o ficheiro pela tabela da seção 4 e leia o teste correspondente.
2. **Branch pequena e focada** (`feat/…`, `fix/…`, `docs/…`). Nunca trabalhe direto em `main`.
3. **Reproduza** o erro (idealmente num teste que falha) ou descreva o comportamento esperado.
4. **Mude o menor módulo possível.** Não refatore o que funciona; não renomeie classes/`data-testid` sem necessidade.
5. **Verifique** (comandos abaixo). **Sempre** rode `npx vite build`: o Vitest não detecta CSS quebrado nem import ausente em runtime de browser.
6. **Se mexeu em UI, olhe a tela** (seção 19). Teste desktop e mobile (390 px de largura).
7. **Commit descritivo** (o que e por quê), push da branch, PR/merge só com aprovação da pessoa responsável.

### Verificação padrão

```bash
npx tsc --noEmit && npx vitest run && npx vite build
```

Não encadeie com `;` depois de um comando que pode falhar — use `&&` para parar no primeiro erro.

### Convenções de commit e Git

- Mensagem em português, primeira linha curta e imperativa ("Corrige…", "Adiciona…"), corpo explicando o motivo.
- **Nunca** `git push --force` em branch compartilhada; se o fast-forward falhar, faça `rebase` na `origin/main` e reverifique.
- Não use `--amend` numa branch que aponta para um commit já em `main`.
- Não commite `.env*`, chaves, `dist/` nem ficheiros temporários de teste visual.

---

## 4. Quero mexer em… → vá para…

| Tarefa | Onde mexer | Observação |
| --- | --- | --- |
| Regra de combate, fusão, ritual, efeito de carta | `src/engine/` (`battleRules.ts`, `fusionEngine.ts`, `cardEffects.ts`, `turnManager.ts`…) | Teste com seed fixa. Regenerar bundle PvP. |
| Comportamento da IA | `src/ai/` (`decisionEngine.ts`, `strategy.ts`, `opponentAI.ts`) | Sempre deixe `end-turn` como saída. |
| Deck, coleção, validação de 40 cartas | `src/store/collectionStore.ts`, `src/engine/deckManager.ts`, `src/components/DeckEditor.tsx`, `DeckCardPreview.tsx` (carta grande ao tocar), `useDeckDrag.ts` (arrastar carta do deck até a coleção para remover; segurar ~0,2 s no toque), `src/deck-editor.css` (classes `dk-*`; `.dk-preview`/`.dk-ghost` ficam em portal e definem as próprias variáveis de cor) | Visual no padrão Perfil/Amigos; não reutilize `.deck-*` (removido). |
| Recompensas / drops de duelista | `src/engine/drops.ts`, `data-source/` e `src/data/drops.json` | Dartz (id 42): migração `shop_dartz_drops*.sql` junto. |
| Menu principal, botões, animação de entrada | `src/components/TitleScreen.tsx`, regras `.main-menu__*` em `src/index.css` e `src/controls.css` | Cuidado com classes legadas duplicadas (seção 21). |
| Roteamento de telas / fluxo narrativo | `src/App.tsx`, `src/ui/storyFlow.ts` | `openingStep` + `duelOriginRef`. |
| Login, cadastro, Google, sync do save | `src/components/AuthPanel.tsx`, `src/store/authStore.ts`, `src/lib/supabase.ts` | |
| Configurações | `src/components/SettingsScreen.tsx`, `src/settings.css`, `src/store/settingsStore.ts` | |
| Perfil do jogador / avatar | `src/components/ProfileScreen.tsx`, `src/components/profile/`, `src/store/profileStore.ts`, `src/profile.css` | |
| Amigos, desafio 1v1, perfil público | `src/friends/`, `src/components/friends/`, `src/friends.css`, `server/authoritative-server.ts` (sala de desafio) | Migração `20261226…friends.sql`. |
| Card Shop (comprar/vender/admin) | `src/shop/`, `src/components/shop/`, `src/shop.css`, migrações `…deck_shop.sql` e `…shop_*.sql`, `docs/DECK-SHOP.md` | Lógica sensível: só aparência no cliente. |
| PvP ranqueado (XP, elos, placar, temporada) | `src/ranked/`, `src/components/ranked/`, `server/ranked/`, migração `…ranked_pvp.sql`, `docs/ONLINE-PVP.md` | Balanceamento só em `src/ranked/rankConfig.ts`. |
| Presente de Natal (Santa Claws) | `src/gift/`, `src/components/ChristmasGiftScreen.tsx`, `src/data/expansionCards.ts`, migração `…christmas_gift.sql` | Só contas Google; resgate decidido no banco. |
| Eventos especiais (Iona, Dartz, Natal) | `src/components/SpecialEventsScreen.tsx`, `SimonIntro.tsx`, `TalkingCanvas.tsx` + `src/ui/rostoFalando.ts` (base) + `dartzFalando.ts` + `simonFalando.ts` (boca/olhos animados no diálogo; coordenadas na arte original e `RECORTE_*` converte para a arte usada), `DartzStarrySky.tsx`, `src/data/*Dialogues*`, `src/special-events.css` | |
| Neve / efeitos de menu | `src/components/SnowFall.tsx` | Respeita `shouldReduceMotion()`. |
| Termos e privacidade | `src/legal/legalDocuments.ts`, `src/components/LegalConsent.tsx`, `src/legal.css` | Texto precisa de revisão jurídica. |
| Protocolo/servidor PvP | `src/online/`, `server/authoritative-server.ts`, `docs/ONLINE-PVP.md` | Regenerar bundle + redeploy Render. |
| Dados de cartas/fusões | `data-source/` + `scripts/build-data.mjs` | `npm run data:build`. |
| Imagens | `public/assets/…`, `public/cards/<id>.jpg` | Prefira WebP otimizado; mantenha o original se for troca de arte. |
| PWA / cache | `vite.config.ts` | |

---

## 5. Stack, requisitos, comandos e variáveis de ambiente

### Dependências principais

React 19 · TypeScript 5.9 (strict) · Vite 7 · Zustand 5 · Tailwind CSS 4 (plugin Vite) · GSAP · lucide-react · `@supabase/supabase-js` · `ws` (servidor PvP) · `tsx` (servidor em dev) · `vite-plugin-pwa` · Vitest (versão em `package.json`) · `@electric-sql/pglite` (testes SQL em memória).

### Instalação

```bash
npm install
cp .env.example .env.local    # opcional: sem Supabase o jogo roda como convidado
npm run dev
```

O projeto **não versiona** `package-lock.json`: use `npm install`, não `npm ci`.

### Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Vite em desenvolvimento. |
| `npm run typecheck` ou `npx tsc --noEmit` | Typecheck. O `tsconfig.json` cobre só `src/`; `server/` **não** entra. |
| `npm test` / `npx vitest run` | Suíte inteira (ambiente Node, sem jsdom). |
| `npx vitest run src/tests/menu.test.ts` | Um ficheiro. |
| `npm run build` | Typecheck + build Vite + service worker. |
| `npx vite build` | Só o build (use depois de mudar CSS/assets). |
| `npm run preview` | Serve `dist/`. |
| `npm run data:build` | Regenera JSONs de `src/data/`. |
| `npm run pvp:server` | Servidor PvP em TS (porta 8787). |
| `npm run pvp:server:standalone` | Roda o bundle `server/pvp-server.cjs` (como no Render). |
| `npx esbuild server/authoritative-server.ts --bundle --platform=node --format=cjs --external:node:* --outfile=server/pvp-server.cjs` | **Regenera o bundle do servidor.** |

### Variáveis de ambiente

| Variável | Onde | Função |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Frontend (build) | URL do projeto Supabase. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend (build) | Chave **publicável** (nunca a service key). |
| `VITE_PVP_WS_URL` | Frontend (build) | WebSocket do PvP; padrão HTTPS: `wss://eclipse-pvp-server.onrender.com/ws`; local: `ws://127.0.0.1:8787/ws`. |
| `VITE_LEGAL_CONTACT_EMAIL` | Frontend (build) | E-mail de contato exibido nos Termos/Privacidade. Sem ele, os textos avisam que o contato não está configurado. |
| `SUPABASE_URL` | Render | URL para o servidor validar JWT/gravar ranqueado. |
| `SUPABASE_SERVICE_ROLE_KEY` (ou `SUPABASE_SECRET_KEY`) | Render **somente** | Credencial de serviço. **Nunca** com prefixo `VITE_`. |
| `PVP_SERVER_MODE=standalone`, `PVP_HOST=0.0.0.0` | Render | Modo e host do servidor. |
| `PORT` / `PVP_PORT` | Render | Porta de escuta. |
| `PVP_GRACE_MS` (300000), `PVP_HEARTBEAT_MS` (15000), `PVP_CHALLENGE_WAIT_MS` | Render (opcionais) | Reconexão, heartbeat, espera de desafio. |
| `RANKED_SEASON_CHECK_MS` (600000) | Render (opcional) | Conferência da virada de temporada. |

Variáveis `VITE_*` entram no bundle **no build**: alterou, faça novo deploy.

---

## 6. Arquitetura e organização dos ficheiros

### Fluxo de dados

```text
Componentes React
  ├─ ui/actions.ts ─► store/gameStore.ts ─► engine/gameEngine.ts   (duelo local e IA)
  ├─ ui/uiStore.ts          estado visual e prévias
  ├─ store/*, shop/*, friends/*, ranked/*, gift/*     stores Zustand + *Api.ts (RPCs Supabase)
  └─ online/onlineClient.ts ── WebSocket ──► server/authoritative-server.ts
                                                 └─ engine/gameEngine.ts (mesmo motor)
Supabase (Auth + Postgres + RLS + RPCs)  ◄── só via funções (`rpc`) para tudo que vale dinheiro/ranking/social
```

### Diretórios

| Caminho | Conteúdo |
| --- | --- |
| `src/engine/` | Regras puras: turnos, campo, combate, fusões, rituais, efeitos, decks, drops, rank de duelo. |
| `src/ai/` | Observação filtrada, estratégia, decisão e execução do turno da IA. |
| `src/store/` | `gameStore`, `collectionStore`, `settingsStore`, `authStore`, `profileStore`, `newCardsStore`, `shopAlertStore`. |
| `src/shop/` | `shopStore`, `shopApi` (RPCs), `shopLogic`, `dropSync`. |
| `src/friends/` | `friendsStore`, `friendsApi`, `friendsRealtime`, bootstrap. |
| `src/ranked/` | `rankConfig` (balanceamento), progressão, matchmaking, API/store, animação de resultado, temporada. |
| `src/gift/` | Presente de Natal: `christmasGiftApi`, `christmasGiftStore`. |
| `src/legal/` | Textos de Termos e Privacidade. |
| `src/online/` | Protocolo, cliente WebSocket, janela de reconexão. |
| `src/ui/` | Ações, labels, efeitos (`attackFx`, `fusionFx`…), progresso, fluxo narrativo, avatares, nome PvP. |
| `src/types/` | Contratos de carta, jogador, campo e estado. |
| `src/data/` | JSONs gerados, `index.ts` (`db`), diálogos, `expansionCards.ts`. |
| `src/components/` | Telas e componentes; subpastas `shop/`, `friends/`, `profile/`, `ranked/`. |
| `src/tests/` | 69 ficheiros `*.test.ts`, `fixtures/`, `support/` (bancos PGlite). |
| `server/` | Fonte TS do PvP, `ranked/` (serviço/backend), bundle `pvp-server.cjs`. |
| `supabase/migrations/` | SQL versionado (aplicado manualmente). |
| `data-source/` | Fontes brutas de cartas, fusões, rituais, duelistas, drops, deck inicial. |
| `scripts/` | `build-data.mjs`, `generate-shop-seed.mjs`. |
| `public/assets/` | Cenários, menu, ícones, intro, eventos, retratos, ranked. |
| `public/cards/` | Imagens de cartas (`/cards/<id>.jpg`). |
| `docs/` | `ONLINE-PVP.md` (PvP + ranqueado), `DECK-SHOP.md` (loja). |
| `dist/` | Saída do build. **Não editar nem versionar.** |

### Ordem global do CSS (`src/main.tsx`)

`index.css` → `duel-field.css` → `controls.css` → `online-pvp-adjustments.css` → `ranked.css` → `pvp-screens.css` → `special-events.css` → `shop.css` → `exit-loading.css` → `profile.css` → `friends.css` → `settings.css` → `deck-editor.css` → `legal.css`. (`dartz-sky.css` é importado pelo próprio `DartzStarrySky.tsx`.)

A regra de **mesma especificidade**: o ficheiro importado depois vence. Antes de criar um seletor, procure se ele já existe nos ficheiros anteriores (`grep -rn "nome-da-classe" src/*.css`).

---

## 7. Fluxo da aplicação e telas

`src/App.tsx` é o roteador por estado. Valores de `OpeningStep`:

```text
splash · intro-video · auth · welcome · menu · settings · profile · friends · public-profile
special-events · card-shop · christmas-gift · deck · free-duel · online
simon · iona-intro · simon-post-duel · royal-guard-dialogue · iona-post-duel
dartz-intro · dartz-post-duel
```

Com `game` no `gameStore`, `App` renderiza `DuelEntry` e depois `Arena`. As fases visuais do duelo (`duelists`, `field`, `scene`, `lp`) não mudam regras.

`duelOriginRef` e `src/ui/storyFlow.ts` definem o retorno e os diálogos pós-duelo. **Ao criar uma nova entrada de partida, defina a origem correta**; sem isso a vitória abre o diálogo errado ou volta à tela errada.

### Menu principal (`TitleScreen.tsx`)

- **Orbe central** (uma opção por vez, setas dentro do círculo): `demo` · `campaign` (em breve) · `free-duel` · `online`.
- **Grupo de atalhos no topo** (`main-menu__utilities--left`): Deck, Perfil, Amigos, Oracle (em breve), Configurações, Sair. No desktop ficam à esquerda; no mobile, Deck à esquerda e os outros cinco à direita. O saldo de Stars (`StarsBalance`) fica no topo à direita (desktop) e logo abaixo do botão de sair (mobile).
- **Cantos inferiores:** `SHOP` (esquerda) e `EXTRA` (direita).
- **Baú de presente** (`main-menu__xmas-gift`): só aparece se o servidor disser que há presente pendente.
- **Neve** (`SnowFall`) e **animação de entrada em cascata** (`.is-reveal`): só tocam na entrada vinda da logo ou depois do login — não ao voltar de outras telas.
- `data-testid` estáveis: `menu-<id>` (`menu-deck`, `menu-profile`, `menu-friends`, `menu-oracle`, `menu-settings`, `menu-logout`, `menu-card-shop`, `menu-special-events`, `menu-christmas-gift`…).

### Autenticação

A splash decide entre `auth` e `menu` pela sessão. `AuthPanel` oferece e-mail, Google, recuperação de senha e convidado (`onGuest` vai para `menu` sem sessão). Sessão autenticada dispara a sincronização do save. O logout do menu e o de Configurações usam o mesmo `logout` de `App.tsx`.

### Timers narrativos

`SIMON_RESULT_HOLD_MS`, `IONA_RESULT_HOLD_MS`, `POST_DUEL_TRANSITION_*` em `App.tsx`. Sempre limpe timers no cleanup e mantenha fallback.

---

## 8. Motor de duelo

Fachada: `src/engine/gameEngine.ts`.

| Função | Responsabilidade |
| --- | --- |
| `createGame()` | Estado inicial, embaralha decks, distribui a mão. |
| `previewChain()` | Valida combinação sem alterar estado. |
| `evaluateChain()` | Resolve cadeia de fusão/equipamento sem mutação. |
| `applyAction()` | Valida e aplica uma ação → novo estado + `GameEvent[]`. |
| `tryAction()` | Converte `RuleError` em resultado consumível pela UI. |

O estado é clonado a cada ação. O RNG é um LCG de 32 bits guardado no estado (seed fixa reproduz o cenário). Contratos em `src/types/game.ts`: `GameState`, `GameAction`, `GameEvent`, `RuleError`, `Phase`, `WinReason`, `DuelStats`.

**Regras base:** 8000 LP · mão inicial de 5 · sem ataque no 1º turno · uma jogada principal por turno (`hasPlayed`) · deck de 40 cartas, máx. 3 cópias · vitória por LP, deck-out ou Exodia · terreno +500 para tipos compatíveis · equipamentos em níveis de 500 (Megamorph usa dois) · cartas em `UNSUPPORTED` não entram em deck válido.

| Módulo | Responsabilidade |
| --- | --- |
| `battleRules.ts` | Ataque, dano, ataque direto, posições. |
| `fieldEngine.ts` | Zonas, stats efetivos, terreno, destruição. |
| `fusionEngine.ts` | Fusões, equipamentos, cadeias. |
| `cardEffects.ts` | Magias, armadilhas, `UNSUPPORTED`, Swords of Revealing Light. |
| `turnManager.ts` | Compra, troca de turno, LP, Exodia, fim de jogo. |
| `deckManager.ts` | Tamanho, cópias, suporte, preparação do deck. |
| `duelRank.ts` | Rank 0–101 e faixas POW/TEC. |
| `drops.ts` | Recompensa determinística por rank e duelista. |
| `guardianStars.ts` / `queries.ts` / `ritualMaterials.ts` | Estrelas guardiãs, consultas derivadas, rituais. |

O servidor PvP chama `createGame()` e `applyAction()` com os mesmos contratos — **não crie regra paralela no servidor**.

---

## 9. IA, deck, coleção e recompensas

- **IA:** `observation.ts` (visão sem cartas ocultas) → `strategy.ts` (pontuação) → `decisionEngine.ts` (simula jogadas) → `opponentAI.ts` (`stepAI` animado, `playAITurn` completo). `gameStore.stepOpponent()` não pode rodar fora do turno da IA, após `winner` nem em partida online.
- **Coleção/deck:** `collectionStore.ts` guarda `owned`, `drops`, `deck`, `draftDeck` (e grava a cada alteração). Exige 40 cartas, máx. 3 cópias, posse suficiente e cartas suportadas. Coleção inicial: `data-source/app/starter-deck.json`. Se o deck salvo for inválido, o duelo cai no starter.
- **Drops:** vitória local concede uma carta do pool do duelista; o rank escolhe entre `SAPow`, `BCD`, `SATec`. `rewardAwarded` é marcado **antes** do registro (evita duplicar). Partidas online não concedem drop. As cartas dropadas são sincronizadas com o servidor (`src/shop/dropSync.ts`) para a loja reconhecer a procedência.
- **Duelistas narrativos:** Simon (1), Iona (40), Guarda Real (41), Dartz (42). Progresso em `src/ui/freeDuelProgress.ts`. Ao adicionar duelista, atualize dados, narrativa, `DuelOrigin`, progresso, tela Free Duel e testes.

---

## 10. Autenticação, sincronização e persistência local

### Supabase no cliente

`src/lib/supabase.ts` cria o cliente se `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` existirem (`isSupabaseConfigured`). Sem elas o jogo funciona como convidado.

`authStore.ts` usa `public.player_saves` (`user_id`, `collection`, `progress`, `settings`, `pvp_name`, perfil…) com **RLS por `auth.uid()`**. Um gatilho no banco impede o cliente de se dar cartas (`shop_guard_collection`): a coleção só aceita cartas do starter, da procedência registrada ou do ledger da loja.

`syncUserData()` faz merge local/remoto: maior quantidade por carta, união dos drops, deck remoto se o local ainda é o starter, maiores contadores de vitória, configurações locais preservadas.

Recuperação de senha: `/?reset=1` ou hash `type=recovery` → `authView = 'update-password'`.

Logout: `signOut()` + limpeza local obrigatória (coleção, progresso, nome PvP, stores de loja/amigos/ranked).

### Chaves locais

| Chave | Dono | Conteúdo |
| --- | --- | --- |
| `yugioh-eclipse:collection:v1` | `collectionStore.ts` | Coleção, drops, deck, rascunho |
| `eclipse-millennium:*-defeated` / `*-defeat-count` | `freeDuelProgress.ts` | Progresso de Simon, Iona, Guarda Real (e Dartz) |
| `eclipse:settings` | `settingsStore.ts` | `effectsMode`, `reducedMotion` |
| `eclipse:pvp-name` | `authStore.ts` / `ui/pvpStorage.ts` | Nome no PvP |
| `eclipse-pvp-session` | `onlineClient.ts` | Sala e token de reconexão (sessionStorage; localStorage por 10 min no iOS/standalone) |

Leituras locais são **sanitizadas**; formato novo ⇒ aceite o antigo ou migre na leitura. Para resetar num teste manual, apague essas chaves nas DevTools.

---

## 11. Supabase: migrações, RPCs e segurança

**As migrações NÃO são aplicadas automaticamente.** A pessoa responsável cola cada ficheiro no SQL Editor do Supabase, **em ordem**. Todas são aditivas e idempotentes.

| Ordem | Ficheiro | Para quê |
| ---: | --- | --- |
| 1 | `20261220000000_ranked_pvp.sql` | PvP ranqueado: perfis, partidas, temporadas, placar, RPCs. |
| 2 | `20261221000000_deck_shop.sql` | Card Shop: Stars, catálogo, ledger, transações, admin, gatilho de `player_saves`. |
| 3 | `20261222000000_shop_featured.sql` | Cartas em destaque (premium) definidas por admin. |
| 4 | `20261223000000_shop_catalog_added_at.sql` | Data de entrada na loja (novidades no topo). |
| 5 | `20261224000000_shop_dartz_drops.sql` | Drops do Dartz registrados como dropáveis. |
| 6 | `20261225000000_shop_dartz_drops_v2.sql` | Drops do Dartz rebalanceados. |
| 7 | `20261226000000_friends.sql` | Amigos: ID público, amizades, pedidos, convites de duelo. |
| 8 | `20261227000000_leaderboard_identity.sql` | `ranked_leaderboard_v2` (avatar + ID público no placar). |
| 9 | `20261228000000_christmas_gift.sql` | Presente de Natal (Santa Claws #723), 1 por conta Google. |

Regras ao criar migração nova: nome com timestamp crescente; `create … if not exists` / `create or replace`; RLS habilitada; funções `SECURITY DEFINER` com `set search_path`, `revoke … from public, anon` e `grant execute … to authenticated`; **verifique `auth.uid()` dentro da função**; nunca confie em parâmetros do cliente para identidade/preço/posse. Se o cliente depende da migração, o cliente deve **degradar com elegância** quando ela ainda não foi aplicada (ex.: `loadLeaderboard` tenta `v2` e cai na v1).

Ordem de deploy segura: **frontend primeiro**, depois a migração (versões antigas em cache não conhecem o gatilho novo) — detalhes em `docs/DECK-SHOP.md`. Registre no PR/commit: "requer aplicar `<arquivo>.sql`".

**Testes de banco** (PGlite, sem Supabase real): `src/tests/support/{shopDb,rankedDb,friendsDb}.ts` carregam as migrações num Postgres em memória com stub de `auth`. Se criar migração que depende de outra, inclua-a na lista do helper correspondente.

---

## 12. Sistemas de produto

### Card Shop (Stars)

`DeckShopScreen` (`src/components/shop/`). Saldo, catálogo, preços, proveniência e admin vivem no Supabase e só mudam por RPCs. Abas: Loja, Vender, Administração (só admin, decidido no servidor). Compras/vendas são idempotentes (`request_id`) e atômicas. O cliente apenas exibe e chama `buyCard`/`sellCard`. **Mudanças visuais não podem tocar na lógica** (`shopStore`, `shopApi`, RPCs). `StarsBalance` é reutilizado no menu. Documentação: `docs/DECK-SHOP.md`.

### PvP Ranqueado

Config de balanceamento **somente** em `src/ranked/rankConfig.ts` (`RANKED_CONFIG`, `RANK_TIERS`). O servidor (`server/ranked/`) valida o JWT do Supabase e grava resultado/XP; o cliente nunca informa XP. Sem `SUPABASE_URL`/`SERVICE_ROLE_KEY` no Render o ranqueado fica `RANKED_UNAVAILABLE` e o PvP normal segue. A aba **Placar** mostra o top 10 e, se o jogador está abaixo, uma linha extra com a posição real. Testes: `rankedProgression`, `rankedBackend`, `rankedServer`, `rankedProtocol`, `rankedResultAnimation`.

### Amigos

ID público (`public_id`), pedidos, lista com presença (Realtime), desafio 1v1 por convite e perfil público. Tudo validado no banco/servidor; nunca em `localStorage`/`player_saves`. O desafio usa salas próprias no servidor PvP e não interfere na fila nem no ranqueado. Código: `src/friends/`, `src/components/friends/`.

### Perfil

Nome, avatar, favoritas e estatísticas (`profileStore`, `src/components/profile/`). Viaja dentro de `settings` do save e é limpo ao sair da conta.

### Presente de Natal (Santa Claws)

Elegível **só** quem entrou com Google (checado no banco via `auth.identities`). Uma cópia por conta, idempotente e atômica; o cliente mostra sucesso só depois da confirmação do servidor e **nunca** concede nada sozinho. O baú só aparece no menu se `christmas_gift_state()` retornar disponível. A carta #723 existe em `src/data/expansionCards.ts` (fora das 722 originais). Testes: `christmasGiftBackend`, `christmasGiftClient`.

### Eventos especiais

Tela **Extra** com cards: Natal de Dartz (neve, fundo próprio) e Iona. Dartz (id 42) tem deck, drops (`drops.json` + migrações) e diálogos próprios. Não sobrescreva o evento de Iona.

### Termos e privacidade

`src/legal/legalDocuments.ts` + `LegalConsent`/`LegalLinks`. O aceite é exigido para criar conta/vincular Google. O contato vem de `VITE_LEGAL_CONTACT_EMAIL`. Os textos devem ser revisados por um advogado antes de produção.

---

## 13. Online PvP e WebSocket

Documentação operacional: [`docs/ONLINE-PVP.md`](docs/ONLINE-PVP.md).

```text
Frontend (Vercel) ── wss://…/ws ──► Render (Node + ws) ── motor + protocolo + salas em memória
```

`src/online/onlineClient.ts` escolhe o endpoint: `VITE_PVP_WS_URL` → `wss://eclipse-pvp-server.onrender.com/ws` (HTTPS) → `ws://127.0.0.1:8787/ws`.

`server/authoritative-server.ts`: fila FIFO e salas em memória; valida identidade e deck (`validateDeck(..., { requireSupported: true })`); usa o mesmo `createGame()`/`applyAction()`; snapshots por perspectiva (`redactForSeat()`, cartas ocultas com `cardId: 0`); `actionId` (idempotência) e `baseRevision` (estado desatualizado); revanche com aceite dos dois; heartbeat 15 s; reconexão `PVP_GRACE_MS`; salas encerradas e sem conexões são descartadas após 10 min.

Protocolo `eclipse-pvp-v1` (64 KiB/mensagem). Cliente→servidor: `queue.join`, `queue.cancel`, `session.leave`, `session.resume`, `duel.action`, `duel.rematch`, `ping`. Servidor→cliente: `queue.waiting`, `duel.found`, `duel.snapshot`, `duel.rejected`, `duel.peer`, `duel.rematch`, `duel.result`, `pong`, `error` (mais mensagens de ranqueado/desafio). Ping do cliente a cada 15 s; sem mensagens por 40 s ⇒ socket zumbi; reconexão com backoff 1–15 s.

**Cartas ocultas:** a UI usa `db.findCard()`; nunca `db.getCard(0)`.

### Bundle do servidor (importante!)

`server/pvp-server.cjs` é o que o Render executa. Ele embute **o motor, os dados (`cards.json`, `drops.json`, expansão) e a config do ranqueado**. Fica desatualizado sempre que qualquer um desses mudar — e então o servidor recusa decks com cartas novas (ex.: Santa Claws #723 → `INVALID_DECK`) ou usa regras antigas.

```bash
npx esbuild server/authoritative-server.ts --bundle --platform=node --format=cjs \
  --external:node:* --outfile=server/pvp-server.cjs
```

Commite o bundle junto com a fonte. Mudança **incompatível** de mensagens ⇒ suba `ONLINE_PROTOCOL_VERSION` e atualize cliente, servidor e testes. Depois do merge, **redeploy no Render** (Manual Deploy → Deploy latest commit, ou deploy automático se configurado). Dica: para checar se o bundle está em dia, gere em `/tmp` e compare com `diff`/`cmp`.

### Teste local

```bash
npm run pvp:server   # terminal 1
npm run dev          # terminal 2
```

Abra duas janelas com armazenamento separado, entre em ONLINE nas duas e teste fila, jogada, resultado, revanche e reconexão (recarregue uma janela durante o duelo).

---

## 14. Dados gerados e cartas de expansão

| Recurso | Quantidade |
| --- | ---: |
| Cartas originais | 722 |
| Entradas de fusão | 25.146 |
| Equipamentos | 34 |
| Rituais | 24 |
| Duelistas/pools | 41 (+ Dartz #42 em `drops.json`) |
| Deck inicial | 40 |

`src/data/index.ts` expõe `db`: `db.getCard()`/`db.getDuelist()` **lançam** em id inexistente; `db.findCard()` é a variante segura (cartas ocultas/desconhecidas). `db.cards` mantém as **722** originais; cartas extras ficam em `db.expansionCards` (`src/data/expansionCards.ts`, ex.: Santa Claws #723) e entram em `db.cardById`. Mantenha o catálogo original intacto e **não invente fusões** para cartas de expansão.

`scripts/build-data.mjs` lê `data-source/ygofm-gamedata/` e `data-source/app/starter-deck.json`, valida referências e sobrescreve `src/data/*.json`:

```bash
npm run data:build && git diff --stat -- src/data && npx vitest run
```

---

## 15. Interface: CSS, sistema visual, animações, PWA

### Sistema visual das telas "modernas" (Perfil, Amigos, Card Shop, Configurações, Deck)

Todas compartilham a mesma linguagem: **superfícies planas, linhas de 1 px, dourado `#e7c772` como único acento, espaçamentos em múltiplos de 4 px**.

- Raiz: `profile-screen` (fixa, rolável) + `<div className="profile-screen__backdrop">` (fundo natalino do menu `menu-christmas-desktop/mobile.webp`, escurecido).
- Cabeçalho: `screen-header profile-header` + botão `btn-ghost btn-menu-return screen-return` + título `screen-title profile-heading`.
- Painel: filete dourado fino, cantos em "colchetes" (`friends-tablet`, `shop-tablet`, `st-tablet`), seções separadas por linhas finas.
- Botões: `friends-btn` (38 px, raio 10, plano; `.is-primary` dourado sólido com texto `#17120a`; `.is-danger`), abas sublinhadas, chips em pílula.
- Variáveis `--pf-gold`, `--pf-line`, `--pf-hair`, `--pf-card`, `--pf-text`, `--pf-muted`, `--pf-danger` são **definidas por tela** (`.profile-screen`, `.friends-screen`, `.shop-screen`…). Elementos renderizados em **portal fora da tela** (diálogos, tooltips) **não herdam** essas variáveis — declare-as também no seletor do portal (ver `.shop-dialog` em `shop.css`).
- Ao criar uma tela nova nesse estilo, copie a estrutura de `SettingsScreen.tsx`/`settings.css` (a mais enxuta).

### Armadilhas de CSS

- **Classes legadas duplicadas** em `index.css`/`controls.css` (ex.: `.main-menu__gift`, `.settings-*`). Antes de nomear algo, `grep -rn "nome" src/*.css`. Use prefixos próprios (`st-`, `shop-`, `main-menu__xmas-gift`).
- `position: fixed` dentro de uma tela precisa de `z-index` coerente com camadas irmãs (`.millennium-welcome > .main-menu__landscape` tem `z-index: 0`).
- Uma animação CSS **substitui** a lista inteira `animation` de um elemento; ao animar elementos que já têm animação (ex.: baú com `bob`), liste todas ou anime um filho. Prefira as propriedades individuais `translate`/`scale` (não colidem com `transform`).
- Overlays em portal (`createPortal` no `<body>`) escapam do escopo CSS da tela.

### Animações e movimento reduzido

`settingsStore.ts` grava `effectsMode` (`full`/`reduced`/`off`) e `reducedMotion`, aplica `data-effects`/`data-motion` em `<html>` e expõe `shouldReduceMotion()`/`areEffectsDisabled()`. Toda animação nova respeita: `prefers-reduced-motion`, `html[data-motion="reduced"]`, `data-effects="reduced"|"off"`.

Boas práticas de desempenho: só `opacity`/`translate`/`scale` (compostos na GPU), `will-change` apenas durante a animação, remova a classe de animação ao terminar (ex.: `.is-reveal` do menu), canvas único para partículas (`SnowFall`) com contagem reduzida em mobile.

### Imagens

Use **WebP otimizado** em `public/assets/`. Fundos do menu: `menu-christmas-desktop/mobile.webp`. Logo do menu: `duel-title-logo-christmas.webp` (a original `duel-title-logo.webp` fica guardada). Ao trocar uma arte, mantenha o ficheiro anterior se a pessoa pedir; se remover o fundo de uma imagem, **confira sobre um fundo contrastante** (magenta) para achar buracos transparentes. Se uma imagem mudar mantendo o nome, versione o nome para vencer o cache do service worker.

### PWA

`vite-plugin-pwa` (`registerType: 'autoUpdate'`), manifest standalone, ícones em `public/icons/`. O service worker pré-armazena js/css/html e imagens; usuários antigos podem ver a versão em cache até o SW atualizar.

---

## 16. Deploy: Vercel, Render e Supabase

Não há `vercel.json`, `render.yaml` nem Dockerfile: tudo é configurado nos painéis.

**Frontend (Vercel):** build `npm run build`, output `dist`, variáveis `VITE_*` (seção 5); novo deploy ao mudar qualquer `VITE_*`. Não crie proxy/rewrite de WebSocket na Vercel.

**Servidor PvP (Render):** serviço Node persistente, start `npm run pvp:server:standalone`, `PVP_SERVER_MODE=standalone`, `PVP_HOST=0.0.0.0`, `PORT` do Render, e para o ranqueado `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`. `GET /` devolve JSON de saúde (`ok`, `protocol`, `queue`, `rooms`, `rankedEnabled`). WebSocket em `/ws`. **Uma única réplica.** No plano gratuito o serviço dorme e a 1ª conexão pode levar ~1 min.

**Supabase:** aplicar migrações (seção 11); em Auth habilite Google e configure redirects; `player_saves` com RLS.

**Ordem quando há mudança de protocolo/motor:** (1) regenerar bundle e commitar; (2) deploy do Render; (3) só então deploy do frontend. **Quando há migração:** frontend primeiro, depois a migração.

---

## 17. Diagnóstico de problemas

| Sintoma | Causa provável | Onde verificar |
| --- | --- | --- |
| Clique de carta não joga | `RuleError`/alvo inválido | `gameStore.error`, `tryAction()`, módulo de `engine/`. |
| IA não termina o turno | Sem ação ou exceção | `opponentAI.ts`, `decisionEngine.ts` (mantenha `end-turn`). |
| Teste varia entre execuções | RNG/tempo no motor | Troque por seed fixa; remova `Math.random()`/`Date.now()`. |
| Carta não entra no deck | `UNSUPPORTED` ou posse insuficiente | `cardEffects.ts`, `validateCollectionDeck()`. |
| Drop duplicado / errado | `rewardAwarded` ou `DuelOrigin` | `gameStore`, `engine/drops.ts`, `storyFlow.ts`. |
| Tela presa em animação | `animationend` não disparou | Fallback por timeout + cleanup. |
| PvP "não conecta" | Render dormindo, URL errada, offline | `VITE_PVP_WS_URL`, console do browser, `GET /` do Render. |
| PvP "deck inválido" com carta nova | **Bundle do servidor desatualizado** | Regenerar `pvp-server.cjs` e redeploy (seção 13). |
| Ranqueado indisponível | Faltam envs no Render (`RANKED_UNAVAILABLE`) ou sessão expirada (`INVALID_TOKEN`) | Env do Render; relogar. |
| Ação PvP rejeitada | `baseRevision` antigo / ação inválida | `duel.rejected`, `authoritative-server.ts`. |
| Tela online quebra com carta oculta | `db.getCard(0)` | Use `db.findCard()`. |
| Loja/Presente/Amigos "não aparece" ou dá erro de RPC | **Migração não aplicada** | Seção 11; rode o `.sql` pendente. |
| Presente de Natal não aparece | Migração não aplicada, conta não-Google ou já resgatado | `christmas_gift_state()`. |
| Botão/painel invisível em diálogo | Variáveis CSS não herdadas em portal | Seção 15. |
| CSS não muda | Regra sobrescrita por ficheiro importado depois / classe legada | `grep` nos `.css`, DevTools, ordem dos imports. |
| Build falha mas testes passam | CSS/asset quebrado | `npx vite build`. |
| Versão antiga para o usuário | Service worker | Recarregue/limpe o SW; versione o asset. |
| `npm ci` falha | Sem lockfile | Use `npm install`. |
| Erro de tipo só no servidor | `server/` fora do `tsconfig` | `npm run pvp:server` ou teste de servidor. |
| JSON de dados "voltou" | `data:build` regenerou | Edite `data-source/`. |
| Teste de markup quebrou após ajuste visual | `data-testid`/handler removido | Preserve contratos ou atualize o teste conscientemente. |

---

## 18. Receitas de manutenção

**Implementar o efeito de uma carta:** confirme dados em `src/data/cards.json` → implemente em `cardEffects.ts` → trate categoria nova em `gameEngine.ts`/tipos → remova de `UNSUPPORTED` só quando completo → atualize IA → teste alvo válido, inválido, campo vazio e online → **regenerar bundle PvP**.

**Adicionar uma tela:** componente em `src/components/` → novo valor em `OpeningStep` e ramo em `App.tsx` → ponto de entrada (menu/fluxo) → CSS no padrão da seção 15 (novo ficheiro importado em `main.tsx`, se grande) → `data-testid` + teste de markup → movimento reduzido e cleanup → desktop e mobile.

**Adicionar duelista narrativo:** deck e drops em `data-source/` + `npm run data:build` (ou `drops.json`+migração, como Dartz) → diálogos em `src/data/` e assets → `openingStep`, `DuelOrigin`, cenário em `App.tsx` → progresso em `freeDuelProgress.ts` + card em `FreeDuelScreen.tsx` → testes (intro, duelo, vitória, derrota, retorno, drop).

**Alterar regra base (LP, mão, deck):** atualize a constante e todos os consumidores (`gameEngine`, `deckManager`, IA, starter, editor, servidor, testes) → regenerar bundle.

**Alterar protocolo online:** `online/protocol.ts` + cliente + servidor juntos; suba `ONLINE_PROTOCOL_VERSION` se incompatível; testes de protocolo, reconexão e cartas ocultas; bundle + deploy do Render **antes** do frontend.

**Criar migração/RPC:** seção 11; adicione teste PGlite (isolamento entre usuários, idempotência, tentativa de forjar pelo cliente, concorrência) e cliente com degradação graciosa.

**Mudar balanceamento do ranqueado:** apenas `src/ranked/rankConfig.ts` + `rankedProgression.test.ts`; regenerar bundle.

**Alterar persistência local:** mantenha sanitização, defaults e compatibilidade; teste JSON inválido, chave ausente, conta nova, troca de conta e logout.

**Reestilizar uma tela existente:** só CSS/classes; não toque em stores/APIs; preserve `data-testid`; siga o sistema visual (seção 15); compare antes/depois.

**Trocar imagem do menu/logo:** converta para WebP (largura ~1280 px, qualidade ~80), confira transparência, atualize `index.html` (preload), `TitleScreen.tsx`, `README` e testes que citam o caminho; mantenha o ficheiro antigo se pedido.

---

## 19. Testes e verificação visual

### Suíte

Vitest, ambiente **Node** (`src/tests/**/*.test.ts`), **sem jsdom**: componentes são testados por **markup estático** (`renderToStaticMarkup`) e por contratos, não por interação. Tipos de teste:

- **Motor/regras** (`game`, `battle`, `fusion`, `drops`, `queries`…): seeds fixas e rejeição de ação inválida.
- **UI por markup** (`menu`, `deckEditor`, `legalConsent`…): `data-testid`, textos, classes contratuais.
- **Servidor** (`pvpServer*`, `online*`, `rankedServer`, `challengeServer`): sobem `ws` local.
- **Banco** (`deckShopBackend`, `rankedBackend`, `friendsBackend`, `christmasGiftBackend`): PGlite + migrações reais.
- **Clientes de API/stores** (`deckShopClient`, `friendsClient`, `christmasGiftClient`).

Um comportamento por `it`; nomeie pela área.

### Verificação visual (para mudanças de UI)

Vitest não vê layout. Para conferir a tela de verdade:

1. Crie uma página temporária (`harness.html` + `src/harness.tsx`) que monta **só o componente**, com stores mockados via `useXStore.setState({...})` (ex.: `status: 'ready'`, usuário fake). Importe **todos os CSS na ordem do `main.tsx`**.
2. Suba `npx vite --port 5199` (para telas que dependem de Supabase configurado, defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` fictícias).
3. Capture com Playwright (Chromium) em **1280×800** e **390×844**.
4. **Apague o harness** antes de commitar (`rm harness.html src/harness.tsx`) e encerre o servidor.

Verifique também: estado vazio, estado de erro, texto longo, teclado (foco visível) e movimento reduzido.

---

## 20. Checklist antes do commit

- [ ] `npx tsc --noEmit` sem erros.
- [ ] `npx vitest run` verde.
- [ ] `npx vite build` aprovado.
- [ ] Mexeu em motor, protocolo, dados de carta/drop, config do ranqueado ou servidor? **Bundle PvP regenerado** e lembrete de redeploy no Render.
- [ ] Criou/alterou SQL? Migração aditiva, idempotente, com RLS/`auth.uid()`, teste PGlite e aviso "aplicar `<arquivo>.sql`".
- [ ] Alterou dados? `npm run data:build` e diff revisto.
- [ ] Alterou UI? Desktop e mobile (390 px) vistos; estados vazio/erro; movimento reduzido.
- [ ] Persistência antiga continua sanitizada ou migrada; troca de conta/logout testados.
- [ ] `data-testid`, `aria-*` e handlers preservados.
- [ ] Nenhum segredo/`.env`, nenhum ficheiro temporário (harness, prints) no commit.
- [ ] Guia/README/`docs/` atualizados se a estrutura mudou.
- [ ] `git diff --check` limpo.

---

## 21. Armadilhas já encontradas

1. **Vitest passa e o build falha** — CSS quebrado/asset ausente só aparece em `vite build`.
2. **Bundle do PvP defasado** — cartas novas viram "deck inválido" no PvP (Santa Claws). Regenere sempre que dados/motor mudarem.
3. **Variáveis CSS em portal** — diálogo da loja ficou com botão invisível porque `--pf-*` só existia em `.shop-screen`.
4. **Classe legada com o mesmo nome** — `.main-menu__gift` já existia e sobrescreveu o novo baú; renomeado para `main-menu__xmas-gift`. Sempre `grep` antes.
5. **z-index entre camadas** — neve invisível atrás de `.main-menu__landscape` (z-index 0) até receber `z-index: 0`.
6. **`min-height: 0` num botão** com `min-height: 42px` herdado colapsou o cabeçalho e sobrepôs o painel.
7. **Grid + `max-height: 100%`** não limita altura; use flex com `height: 100dvh` e `min-height: 0` (diálogo de termos no mobile).
8. **Flood-fill para remover fundo preto** apagou áreas escuras internas da logo; use a silhueta fechada (morfologia) e confira sobre magenta.
9. **Animação substitui `animation`** — ao adicionar uma entrada, preserve as animações infinitas existentes (baú, anel dos cantos).
10. **Coleção do cliente é "clampada" pelo gatilho** do banco (`shop_guard_collection`): em testes use cartas do starter/ledger.
11. **Migração não aplicada** gera "função não existe" no cliente: trate o erro e avise a pessoa responsável.
12. **`rm -rf` de pastas de trabalho e `push --force`** são bloqueados/indesejados; use `rm -f` em ficheiros e `rebase` + push normal.

---

## 22. Problemas conhecidos e limites

- A campanha e o **Oracle** estão "em breve".
- Filas, salas e sessões do PvP ficam em memória; reiniciar o Render encerra partidas. Servidor em **uma réplica**.
- `server/pvp-server.cjs` é versionado à mão e pode divergir da fonte (seção 13).
- `server/` não está no `tsconfig` principal.
- Sem lockfile versionado.
- O bundle principal passa de 500 kB; há margem para code splitting (`DeckEditor`, `OnlinePvpScreen`, dados grandes).
- `src/index.css` concentra estilos de muitas telas.
- Nem todas as 722 cartas têm efeito implementado.
- Não há camada de áudio.
- Textos legais precisam de revisão jurídica; `VITE_LEGAL_CONTACT_EMAIL` precisa ser configurado.
- Não há `vercel.json`/`render.yaml`/Dockerfile; configurações de deploy ficam nos painéis. As migrações Supabase **estão** versionadas, mas aplicadas manualmente.

---

## 23. Glossário

| Termo | Significado |
| --- | --- |
| **Stars** | Moeda da loja (Card Shop). Saldo no servidor. |
| **Starchips** | Custo original de cartas no jogo base (não é a moeda da loja). |
| **Drop** | Carta recebida por vitória contra um duelista. |
| **Proveniência** | Registro de como cada cópia foi obtida (starter, drop, compra, presente). |
| **POW / TEC (`SAPow`, `BCD`, `SATec`)** | Pools de drop por faixa de rank do duelo. |
| **Seat** | Assento (`player`/`opponent`) na perspectiva de um jogador online. |
| **Snapshot / `redactForSeat`** | Estado do duelo enviado ao cliente com cartas ocultas removidas. |
| **`baseRevision` / `actionId`** | Detecção de estado desatualizado / idempotência de ações PvP. |
| **Tier / Elo** | Faixa do ranqueado (Bronze → Lendário). |
| **Temporada** | Ciclo mensal (UTC) do ranqueado, com soft reset. |
| **`public_id`** | ID público do jogador para Amigos/placar (≠ `auth.uid()`). |
| **Expansão** | Cartas fora das 722 originais (`expansionCards.ts`), ex.: #723. |
| **Harness** | Página temporária para ver um componente isolado e tirar prints. |
| **RPC `SECURITY DEFINER`** | Função do Postgres que roda com privilégios do dono e valida a identidade internamente. |

---

## 24. Licenças e marcas

`data-source/ygofm-gamedata/LICENSE` aplica-se ao conjunto de dados indicado por esse ficheiro; não é licença geral para código, marcas, imagens ou recursos de terceiros. Yu-Gi-Oh! e Forbidden Memories pertencem aos respetivos titulares. Este é um projeto independente e não oficial; verifique os termos aplicáveis antes de redistribuir código, dados, imagens ou marcas.
