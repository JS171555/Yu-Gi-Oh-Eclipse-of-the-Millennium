# Guia técnico — Yu-Gi-Oh! Eclipse of the Millennium

Este guia descreve o estado atual do projeto, seus pontos de extensão e os limites conhecidos da demo. O jogo é uma aplicação web client-side com duelo local contra IA, editor de deck, coleção persistida, eventos narrativos e Free Duel desbloqueável. Campanha completa, contas de usuário, sincronização entre dispositivos e modo online ainda não estão implementados.

## Estado atual do produto

O menu principal oferece quatro caminhos funcionais:

- **DEMO:** inicia a introdução narrativa de Simon Muran e o duelo demonstrativo.
- **DECK:** abre o editor de coleção e deck.
- **FREE DUEL:** lista os duelistas liberados após vitórias anteriores.
- **EVENTS:** abre o evento narrativo de Iona, `A Maldição de Atlântida`.

**CAMPAIGN** e **Online mode** aparecem como `COMING SOON` e não executam navegação.

O fluxo de história disponível é composto por:

1. Introdução e duelo contra Simon Muran.
2. Diálogo pós-duelo de Simon quando a partida veio da DEMO.
3. Diálogo do Guarda Real e duelo correspondente após a vitória narrativa contra Simon.
4. Evento de Iona, com introdução, duelo contra sua forma demoníaca, transformação e diálogo de libertação.
5. Registro local das vitórias e desbloqueio dos duelistas no Free Duel.

Iona também pode ser enfrentada novamente pelo evento. Simon, Iona e o Guarda Real aparecem no Free Duel quando possuem pelo menos uma vitória registrada.

## Stack e execução

O projeto usa React 19, TypeScript, Vite 7, Zustand, Tailwind CSS 4 via plugin Vite, Vitest e `vite-plugin-pwa`. O frontend, as regras, a IA, a coleção e o progresso são executados no navegador. Não há backend, autenticação, banco remoto ou API de partidas configurados neste repositório.

O ponto de entrada é `src/main.tsx`. Ele monta `App` dentro de `StrictMode` e importa, nesta ordem, `src/index.css`, `src/duel-field.css` e `src/controls.css`. A ordem é relevante: `controls.css` aplica a camada final de estilos dos controles.

### Requisitos e comandos

Requer Node.js e npm compatíveis com Vite 7. O repositório contém `package-lock.json`, portanto instalações reproduzíveis podem usar `npm ci`.

```bash
npm install
npm run dev
```

Comandos disponíveis:

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento do Vite. |
| `npm run typecheck` | Executa `tsc --noEmit`. |
| `npm test` | Executa a suíte Vitest uma vez. |
| `npm run test:watch` | Executa a suíte em modo de observação. |
| `npm run build` | Executa typecheck e gera o build de produção em `dist/`. |
| `npm run preview` | Serve o build de produção localmente. |
| `npm run data:build` | Reconstrói os JSONs derivados em `src/data/`. |

A última validação do projeto passou com **440 testes em 29 arquivos**, além de typecheck e build. O build informa um aviso de bundle JavaScript acima de 500 kB após minificação. Esse aviso não impede a geração do `dist/`, mas code splitting deve ser avaliado se o bundle continuar crescendo.

## Arquitetura do runtime

`src/App.tsx` coordena as telas e o fluxo de história. O estado `openingStep` controla splash, menu, Eventos, Deck, Free Duel e diálogos narrativos. Quando existe uma partida em `gameStore`, `App` renderiza a entrada de duelistas, a arena ou as transições pós-duelo.

O estado da partida é separado do estado visual:

- `src/store/gameStore.ts` mantém `GameState`, eventos da última ação, erro de regra, recompensa e operações de início, despacho, IA e saída.
- `src/ui/uiStore.ts` mantém seleção de cartas, foco, prévias de fusão e invocação, alvos, painel, mensagens, log, efeitos temporários, números flutuantes e animações.
- `src/store/collectionStore.ts` mantém coleção, histórico de drops, deck válido e rascunho do editor.

Uma ação visual deve montar um `GameAction` e passar pelo store. Componentes não devem alterar diretamente `GameState` para contornar uma regra. A camada visual pode falhar sem desfazer uma ação já aceita pelo motor.

### Mapa de diretórios

- `src/App.tsx`: roteamento de telas e fluxo de história.
- `src/components/`: telas e componentes React do menu, arena, cartas, diálogos, eventos, deck, resultado e efeitos.
- `src/engine/`: regras determinísticas do duelo.
- `src/ai/`: observação filtrada, estratégia, decisão e execução da IA.
- `src/store/`: estado persistente ou de partida, usando Zustand.
- `src/ui/`: despacho de ações, labels, efeitos visuais, progresso de Free Duel e estado visual.
- `src/types/`: contratos de cartas, campo, jogadores e jogo.
- `src/data/`: JSONs derivados, diálogos e consultas indexadas em `data/index.ts`.
- `src/tests/`: testes unitários, de integração, de markup e de fluxos narrativos.
- `data-source/ygofm-gamedata/`: fontes normalizadas de cartas, fusões, duelistas, equipamentos, rituais, decks e drops.
- `data-source/app/starter-deck.json`: composição do deck inicial do aplicativo.
- `scripts/build-data.mjs`: normalização e validação dos dados derivados.
- `public/cards/`: imagens das cartas.
- `public/assets/`: cenários, logos, retratos, mapas, efeitos e outros recursos estáticos.
- `index.html`: documento base do Vite.
- `vite.config.ts`: plugins Vite, PWA e configuração Vitest.
- `package.json` e `package-lock.json`: dependências e scripts.
- `dist/`: artefatos gerados por `npm run build`; não editar manualmente.

## Fluxo de telas e narrativa

### Menu, Demo e entrada do duelo

`TitleScreen.tsx` preserva os IDs funcionais `menu-demo`, `menu-campaign`, `menu-free-duel`, `menu-deck`, `menu-online-mode` e `menu-iona-gift`. O botão de Eventos é flutuante e permanece fixo na viewport. A barra de rolagem do menu fica visualmente oculta sem desativar a rolagem.

A DEMO abre `SimonIntro` com `cinematicEntry`. Essa entrada usa fade e chegada do personagem sincronizados em 2,3 segundos. A preferência `prefers-reduced-motion` reduz a animação para uma troca imediata.

`DuelEntry.tsx` apresenta os duelistas antes da arena. Depois da apresentação, `Arena.tsx` passa pelas fases `field`, `scene` e `lp` para materializar o campo, revelar a interface e apresentar os pontos de vida. Essas fases são visuais e não alteram a autoridade das regras.

### Diálogos narrativos

`SimonIntro.tsx` é o componente compartilhado por Simon, Iona e Guarda Real. As linhas ficam em:

- `src/data/simonIntro.ts`;
- `src/data/ionaIntro.ts`;
- `src/data/royalGuardIntro.ts`.

O componente controla digitação progressiva, avanço por clique ou teclado, contador de falas, progresso e encerramento. As artes usam um quadro proporcional comum, com `object-fit: contain`, para preservar o enquadramento de cada arquivo sem distorção. As regras responsivas mantêm a mesma relação entre personagem e caixa de diálogo no desktop e no mobile.

`ArenaScenery.tsx` fornece os cenários compartilhados entre diálogo e duelo. Simon usa o cenário noturno do templo. Iona usa versões desktop e mobile das ruínas de Atlântida. O Guarda Real usa versões desktop e mobile do corredor principal do palácio.

### Eventos Especiais

`SpecialEventsScreen.tsx` apresenta `A Maldição de Atlântida` com mini mapa, resumo, progresso local e ações de início. O início usa a transição vermelha `special-event-red-suspense`, com fallback por timer para que uma interrupção de animação não deixe a tela bloqueada. O evento abre a introdução de Iona e reutiliza o fluxo normal de duelo.

A vitória contra Iona ativa a transformação em `IonaTransformation.tsx`. Depois da transformação, o jogo abre o diálogo de libertação e retorna ao menu ou ao Free Duel, conforme a origem da partida.

### Free Duel

`FreeDuelScreen.tsx` reutiliza o fluxo normal de partida. Os cards disponíveis são Simon, Iona e Guarda Real, conforme o progresso persistido. Cada card mostra o contador próprio de vitórias. A tela possui estado vazio quando nenhum duelista foi liberado.

A origem do duelo é registrada em `src/ui/storyFlow.ts`. Ela determina se a vitória deve abrir o diálogo pós-duelo de Simon, o diálogo de Iona ou retornar diretamente ao menu/Free Duel.

## Motor de regras

`src/engine/gameEngine.ts` é a fachada das regras. As principais operações são:

- `createGame()`: cria uma partida com decks preparados, mãos iniciais, 8000 LP e jogador ativo no turno 1.
- `previewChain()`: valida uma combinação sem alterar o estado.
- `evaluateChain()`: resolve uma cadeia de fusão ou equipamento sem mutar a partida.
- `applyAction()`: valida e aplica uma ação, produzindo novo estado e eventos.
- `tryAction()`: transforma `RuleError` em resultado que a interface pode exibir.

O motor clona o estado antes de aplicar ações. A implementação usa RNG determinístico de 32 bits em `src/utils/random.ts`; seeds devem ser mantidas nos testes que dependem de reprodução.

### Estado e contratos

`src/types/game.ts` define:

- `GameState`: duelista adversário, seed, turno, jogador ativo, fase, terreno, jogadores, estatísticas, vencedor e motivo da vitória.
- `GameAction`: jogar carta ou cadeia, ativar carta baixada, alterar posição, atacar e encerrar turno.
- `GameEvent`: compra, invocação, fusão, equipamento, mágica, ritual, terreno, posição, ataque, virada, destruição, dano, cura e fim de jogo.
- `RuleError`: erro esperado de regra, tratado sem encerrar a aplicação.

As condições de vitória são `life-points`, `deck-out` e `exodia`. A partida começa com 8000 LP para cada lado. O jogador começa no turno 1, recebe mão inicial de cinco cartas e não pode atacar no primeiro turno. Há uma jogada principal de carta por turno. Cartas baixadas podem ser ativadas conforme as regras da carta.

### Módulos de regras

- `battleRules.ts`: ataques, dano, batalha direta e confronto entre posições.
- `fieldEngine.ts`: zonas, estatísticas efetivas, terreno e destruição.
- `fusionEngine.ts`: combinações, fusões, equipamentos e cadeias.
- `cardEffects.ts`: efeitos de mágicas e armadilhas, cartas suportadas e lista de exceções.
- `turnManager.ts`: compra, turnos, LP, Exodia, Swords of Revealing Light e encerramento.
- `deckManager.ts`: deck de 40 cartas, limite de três cópias, preparação e embaralhamento.
- `duelRank.ts`: rank do duelo e escolha do pool de drop.
- `drops.ts`: sorteio determinístico da recompensa oficial.
- `guardianStars.ts`: relações das estrelas guardiãs.
- `queries.ts`: consultas derivadas utilizadas pelo motor e pela interface.
- `ritualMaterials.ts`: validação e resolução de materiais de ritual.

### Mecânicas implementadas

O motor cobre monstros em ataque, defesa e virados para baixo; ataques diretos; fusões; equipamentos; rituais; estrelas guardiãs; terrenos; mágicas; armadilhas suportadas; dano; cura; destruição; deck-out; Exodia; e Swords of Revealing Light.

Os terrenos aplicam bônus de 500 pontos aos tipos beneficiados. Equipamentos aplicam níveis de 500 pontos. Megamorph usa dois níveis. As cartas de efeito são mantidas em catálogos explícitos em `cardEffects.ts`.

As mágicas implementadas incluem dano, cura, Raigeki, Dark Hole, destruição por tipo, destruição por ATK mínimo, terrenos, parada de defesa, Swords of Revealing Light, revelação de cartas, Feather Duster, Shadow Spell e Cursebreaker. As dez armadilhas catalogadas em `TRAP_EFFECTS` cobrem destruição do atacante, cancelamento de ataque, reflexão de dano, cura invertida, equipamento invertido e variações por ATK.

Cartas sem efeito inequívoco permanecem em `UNSUPPORTED`. Um card existir no catálogo não significa que possa ser usado no deck ou no duelo. O editor e `validateCollectionDeck()` recusam cartas não suportadas.

## Deck, coleção e recompensas

### Regras do deck

`src/engine/deckManager.ts` define `DECK_SIZE = 40` e `MAX_COPIES = 3`. O deck do jogador precisa ter exatamente 40 cartas, respeitar o limite de cópias, usar cartas possuídas e conter somente cartas suportadas pelo motor.

`DeckEditor.tsx` mantém o rascunho em memória enquanto ele está incompleto. Cada alteração atualiza a tela. A persistência e a promoção para o deck ativo acontecem quando o rascunho é válido. O botão de retorno bloqueia a saída enquanto faltarem cartas ou existir outro erro de validação. O editor oferece abas **Drops** e **Todas**, além de ordenação por número, nome ou ATK. Não há busca.

No desktop, o deck fica à esquerda e a coleção à direita. No mobile em retrato, a coleção fica acima e o deck abaixo. Em paisagem baixa, o layout usa duas colunas para preservar a área útil.

### Persistência local

`collectionStore.ts` usa a chave `yugioh-eclipse:collection:v1` e mantém:

- `owned`: quantidade possuída por ID;
- `drops`: histórico de IDs obtidos, com duplicatas;
- `deck`: último deck válido;
- `draftDeck`: rascunho persistido somente quando válido.

A coleção começa com as cartas do deck inicial. Remover uma carta do deck não remove a carta da coleção. Dados inválidos ou incompatíveis são sanitizados no carregamento, e o deck inicial funciona como fallback.

O progresso de duelistas fica separado da coleção. `src/ui/freeDuelProgress.ts` usa estas chaves:

- `eclipse-millennium:simon-defeated` e `eclipse-millennium:simon-defeat-count`;
- `eclipse-millennium:iona-defeated` e `eclipse-millennium:iona-defeat-count`;
- `eclipse-millennium:royal-guard-defeated` e `eclipse-millennium:royal-guard-defeat-count`.

Saves antigos que armazenavam apenas o booleano de derrota são migrados para a contagem 1.

### Drops e rank

`src/engine/drops.ts` sorteia a recompensa com o mesmo RNG da partida. Cada vitória concede no máximo uma carta. `gameStore` marca `rewardAwarded` antes de registrar o drop, para impedir duplicação. Se o sorteio ou o armazenamento falhar, a vitória continua válida e o erro é enviado ao console.

Os dados atuais contêm 41 duelistas, cada um com pools oficiais `SAPow`, `BCD` e `SATec`. Os pools devem somar 2048. `duelRank.ts` calcula o rank a partir de turnos, ataques eficazes, vitórias defensivas, cartas baixadas, fusões, equipamentos, mágicas, armadilhas, cartas restantes no deck e LP final. O valor é limitado a 0–101 e convertido nas faixas oficiais de POW/TEC.

A recompensa usa o `opponentId` da partida. Não use o pool de Simon como fallback para vitórias contra Iona ou Guarda Real.

## IA

A IA está em `src/ai/`. `observation.ts` fornece uma projeção filtrada do estado e não deve expor cartas ocultas do jogador. `strategy.ts` contém heurísticas. `decisionEngine.ts` gera e pontua jogadas. `opponentAI.ts` executa uma ação por vez, para permitir animações, ou o turno inteiro.

A IA planeja ataques usando as informações públicas do campo, considera letalidade, dano, trocas, risco de armadilha e monstros disponíveis. Ela simula jogadas de invocação, fusão, ritual, equipamento, magia, dano, cura, remoção e terreno antes de escolher. O estado não deve ser ampliado com informação escondida apenas para melhorar a decisão da IA.

Como o motor também valida as ações da IA, `stepOpponent()` deve manter o tratamento de `RuleError` e a proteção contra chamadas fora do turno ou após o fim da partida.

## Dados e geração

Os JSONs importados pelo runtime ficam em `src/data/` e são indexados por `src/data/index.ts`. O catálogo atual contém:

| Recurso | Quantidade atual |
| --- | ---: |
| Cartas | 722 |
| Entradas de fusão | 25.146 |
| Alvos de equipamento | 34 cartas de equipamento catalogadas |
| Rituais | 24 |
| Duelistas | 41 |
| Pools de deck | 41 |
| Duelistas com pools de drop | 41 |
| Deck inicial | 40 cartas |

`data/index.ts` expõe buscas por carta, duelista, deck, drop, fusão exata, equipamento e ritual. As constantes `IONA_DUELIST_ID = 40` e `ROYAL_GUARD_DUELIST_ID = 41` identificam os duelistas narrativos adicionados ao fluxo do aplicativo.

`build-data.mjs` lê `data-source/ygofm-gamedata/`, normaliza os arquivos e sobrescreve os JSONs derivados. O script valida 722 cartas, referências de fusão, equipamentos, rituais, pools com soma 2048 e deck inicial de 40 cartas.

Para atualizar dados:

```bash
npm run data:build
git diff -- src/data
npm test
```

Edite a fonte correta. Não corrija manualmente somente um JSON gerado, porque a próxima execução do gerador irá sobrescrevê-lo. O arquivo `data-source/ygofm-gamedata/LICENSE` deve acompanhar qualquer redistribuição dos dados normalizados.

## Interface, recursos e responsividade

`src/index.css` concentra o layout geral e as telas narrativas. `src/duel-field.css` trata o tabuleiro e os layouts do duelo. `src/controls.css` unifica botões, abas, cartas, painéis, barras de LP e ações de resultado.

As telas principais usam cenários estáticos em `public/assets/`. Cartas usam `/cards/<id>.jpg`. A tela do evento usa `events/atlantis-minimap.webp`. Logos e retratos ficam em `assets/menu/` e `assets/portraits/`.

O menu principal foi reorganizado em duas colunas no desktop e em composição empilhada no mobile. O logo e os textos de identidade compartilham o mesmo eixo no desktop. O botão de Eventos é fixo e flutuante. A barra de rolagem é ocultada visualmente, mas o menu continua rolável quando necessário.

As últimas alterações visuais também padronizaram o quadro dos personagens nas cenas de diálogo e criaram uma entrada de 2,3 segundos para Simon na DEMO. As animações devem continuar desacopladas do motor e respeitar `prefers-reduced-motion`.

Preserve os `data-testid`, atributos de acessibilidade e handlers existentes. Eles são usados pelos testes e pelos fluxos de validação. Evite efeitos pesados, filtros animados e deslocamentos desnecessários em telas que são essencialmente estáticas.

## PWA e build de produção

`vite.config.ts` usa `vite-plugin-pwa` com `registerType: 'autoUpdate'`. O manifesto define nome, idioma `pt-BR`, orientação livre, modo standalone e cores escuras do projeto.

O Workbox precacheia arquivos `js`, `css`, `html`, `ico`, `png`, `svg`, `webp`, `woff2` e `json` abaixo de 3 MiB. Imagens de carta em `/cards/<id>.jpg` usam `CacheFirst`, com no máximo 800 entradas e expiração de 30 dias.

O build sai em `dist/`. A hospedagem precisa servir a SPA na rota `/` e os recursos estáticos nos caminhos absolutos usados pela aplicação. Ao alterar manifesto, base URL, padrões de cache ou nomes de cache, revise o comportamento de usuários que já instalaram uma versão anterior.

## Testes e fluxo de manutenção

A configuração Vitest fica em `vite.config.ts`, com ambiente Node e descoberta em `src/tests/**/*.test.ts`. A suíte cobre motor, combate, fusões, efeitos, decks, dados, IA, consultas, drops, rank, editor, menu, eventos, diálogos, efeitos visuais, caminhos de vitória e desbloqueios.

Os fixtures determinísticos ficam em `src/tests/fixtures/`. `src/tests/helpers.ts` fornece estados base e utilitários para montar partidas. Use seeds fixas quando o caso depender de RNG.

Para uma alteração de regra:

1. Defina casos válidos, inválidos e limites.
2. Implemente a validação no módulo de `src/engine/` adequado.
3. Atualize tipos, store e componentes somente se a interface precisar expor a mudança.
4. Atualize a observação e a estratégia da IA se a regra puder ser usada pelo oponente.
5. Acrescente testes em `src/tests/`.
6. Execute `npm run typecheck`, `npm test` e `npm run build`.
7. Revise `git diff`, assets, JSONs derivados e os fluxos desktop/mobile.

Para uma alteração visual:

1. Preserve `data-testid`, acessibilidade e handlers.
2. Teste pelo menos um viewport desktop e um viewport mobile.
3. Verifique cenas com e sem conteúdo desbloqueado.
4. Respeite `prefers-reduced-motion`.
5. Confirme que uma falha visual não interrompe uma ação já aceita pelo motor.

## Limites conhecidos

- Não há campanha completa.
- Campaign e Online mode são apenas estados `COMING SOON` no menu.
- Não há backend, autenticação, PvP remoto ou sincronização entre dispositivos.
- A coleção e o progresso são locais ao navegador.
- O catálogo possui cartas e dados de origem além dos efeitos implementados. Cartas não suportadas são recusadas pelo editor e pelo início do duelo.
- O build ainda emite aviso de bundle principal acima de 500 kB.

## Licenças, marcas e recursos de terceiros

`data-source/ygofm-gamedata/LICENSE` acompanha a licença do conjunto de dados normalizado. Ela não é uma licença geral do código, das marcas, das imagens ou dos demais recursos de terceiros.

Yu-Gi-Oh! e Forbidden Memories são propriedades de seus respectivos titulares. Este projeto é independente e não é apresentado como produto oficial. Revise os termos aplicáveis antes de redistribuir código, dados, imagens ou marcas.
