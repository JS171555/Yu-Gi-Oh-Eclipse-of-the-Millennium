# Guia técnico — Yu-Gi-Oh Eclipse of the Millennium

Este documento descreve a estrutura atualmente existente no repositório e serve como referência para manutenção, correções e desenvolvimento de funcionalidades. O projeto está em desenvolvimento: a interface apresenta uma demo jogável, enquanto opções como campanha, duelo livre e edição de deck estão desabilitadas.

## Visão geral

Aplicação web client-side Yu-Gi-Oh Eclipse of the Millennium. O frontend usa React 19, TypeScript, Vite, Zustand e Tailwind CSS 4. O motor de duelo, a IA e os dados do jogo são executados e armazenados no navegador; não há backend ou API de servidor configurados no código atual. O Vite PWA gera service worker e manifesto com a marca Yu-Gi-Oh Eclipse of the Millennium para instalação e cache offline.

O fluxo principal é: `src/main.tsx` monta `src/App.tsx`; a interface envia ações pelo store Zustand; `src/engine/gameEngine.ts` valida e aplica regras, produzindo novo estado e eventos; a UI atualiza o tabuleiro, o log e as animações. A IA consulta uma observação filtrada do estado e usa o mesmo motor para executar ações.

## Preparar e executar

Requer Node.js e npm compatíveis com Vite 7. O repositório não contém lockfile; para instalar as dependências declaradas, use:

```bash
npm install
npm run dev
```

O Vite imprime a URL local no terminal. Os comandos disponíveis são:

```bash
npm run typecheck  # verifica os tipos sem gerar arquivos
npm test            # executa a suíte uma vez
npm run test:watch  # executa a suíte em modo de observação
npm run build       # typecheck e build de produção em dist/
npm run preview     # serve localmente o build já criado
npm run data:build  # regenera os JSONs derivados das fontes de dados
```

Antes de enviar uma alteração, rode `npm run typecheck`, `npm test` e `npm run build`. Em uma instalação verificada durante a elaboração deste guia, os três passaram e os 115 testes passaram. O build exibiu um aviso de bundle JavaScript acima de 500 kB; considere code splitting se a interface e os recursos continuarem crescendo.

## Mapa do repositório

- `src/App.tsx`: composição das telas e transição entre menu, entrada de duelo, arena e resultado.
- `src/components/`: componentes React da interface — menu, arena, cartas, slots, painéis, tela de resultado e efeitos de cena.
- `src/engine/`: regras determinísticas da partida, sem responsabilidade de apresentação.
- `src/ai/`: observação do oponente e avaliação/escolha de ações.
- `src/store/gameStore.ts`: estado de partida e integração do store com motor e IA.
- `src/store` e `src/ui/uiStore.ts`: separar o estado das regras do estado transitório da interface (seleção, foco, toasts, animações e log).
- `src/ui/`: despacho das ações humanas, textos auxiliares e efeitos visuais de combate, fusão, equipamento e eventos.
- `src/types/`: tipos TypeScript centrais para cartas, campo, jogador, ações e estado do duelo.
- `src/data/`: JSONs consumidos pelo runtime e `index.ts`, que cria as consultas indexadas `db`.
- `data-source/ygofm-gamedata/`: dados de origem do jogo e licença do conjunto de dados.
- `data-source/app/starter-deck.json`: definição do deck inicial mantido pelo aplicativo.
- `scripts/build-data.mjs`: normalizador/verificador que reconstrói os dados de `src/data/`.
- `src/tests/`: testes unitários e de integração do motor, da IA, da UI e dos dados; `fixtures/` guarda estados conhecidos.
- `public/cards/`: imagens de cartas servidas estaticamente; `public/assets/` e `public/icons/` guardam outros recursos.
- `index.html`, `vite.config.ts`, `tsconfig.json` e `package.json`: entrada e configuração de build, PWA, TypeScript e scripts.

## Arquitetura e pontos de extensão

### Motor de jogo

`src/engine/gameEngine.ts` é a fachada das regras. `createGame()` constrói uma partida; `previewChain()` e `evaluateChain()` permitem pré-visualizar combinações; `applyAction()` valida uma `GameAction` e retorna `ActionResult` com estado e eventos; `tryAction()` converte `RuleError` em resultado tratável pela interface. `applyAction()` clona o estado recebido com `structuredClone`, portanto as regras não devem depender de mutações no objeto de entrada.

Módulos especializados:

- `battleRules.ts`: comparação de ataque/defesa, dano e estrelas guardiãs.
- `fieldEngine.ts`: estatísticas efetivas, terrenos, zonas e destruição de monstros.
- `fusionEngine.ts`: consulta de fusões e resolução ordenada de cadeias de fusão/equipamento.
- `cardEffects.ts`: catálogo de efeitos suportados, parâmetros de terreno/equipamento e lista de cartas não suportadas.
- `turnManager.ts`: início e fim de turno, compra, LP, Exodia, Swords of Revealing Light e condições de vitória.
- `deckManager.ts`: deck de 40 cartas, limite de cópias e preparação/embaralhamento.
- `queries.ts`: consultas derivadas para regras e interface.

Mantenha as validações no motor. Um componente não deve alterar diretamente o estado de jogo para “forçar” uma jogada; deve montar uma ação tipada e encaminhá-la por `dispatchPlayer()` ou pelo store. Erros esperados de regras devem usar `RuleError`, para que `tryAction()` apresente feedback sem encerrar a aplicação.

### Ações, estado e eventos

Os contratos principais estão em `src/types/game.ts`. `GameAction` representa as entradas (jogar, ativar carta baixada, mudar posição, atacar e encerrar turno); `GameEvent` comunica efeitos resultantes da ação (compra, fusão, invocação, dano, destruição, etc.). Para uma regra nova, verifique se precisa de novo tipo de ação ou evento, implemente sua validação no motor e cubra a mudança com testes. A camada visual usa `lastEvents` e `prevGame` para narrar/animar resultados.

O estado durável do duelo pertence a `GameState` e `PlayerState`. O estado visual não deve ser colocado no motor: `uiStore` é deliberadamente separado para seleção de cartas, painel, foco, animações, mensagens e histórico visual.

### Interface e animações

`src/App.tsx` organiza as etapas da experiência; `Arena.tsx`, `FieldSide.tsx`, `MonsterSlot.tsx`, `SpellSlot.tsx`, `Hand.tsx` e `ActionPanel.tsx` compõem o campo e a interação. `src/ui/actions.ts` é o ponto central para despachar ações humanas e iniciar efeitos visuais associados. `src/index.css` concentra a maior parte dos estilos; `src/duel-field.css` contém estilos específicos do campo.

Ao adicionar animações, mantenha-as desacopladas das regras: uma falha ou ausência de efeito visual não deve desfazer uma ação já aceita pelo motor. Respeite as preferências de movimento reduzido quando introduzir novas transições e preserve os atributos `data-testid` utilizados pelos testes.

## Dados de cartas e recursos

Os dados utilizados durante o jogo são importados estaticamente de `src/data/`. Eles incluem 722 cartas, 25.146 entradas de fusão, 39 duelistas, 24 rituais, alvos de equipamento e pools de deck. `src/data/index.ts` expõe `db`, com buscas por ID, deck, fusão, equipamento e ritual.

As fontes normalizadas vêm de `data-source/ygofm-gamedata/`; `scripts/build-data.mjs` converte esses arquivos para os formatos esperados pelo runtime e valida, entre outros pontos, referências de cartas, pools somando 2048 e deck inicial com 40 cartas. Para alterar o deck inicial, edite `data-source/app/starter-deck.json`. Para atualizar dados de origem, altere os arquivos de `data-source/ygofm-gamedata/`. Depois rode:

```bash
npm run data:build
git diff -- src/data
npm test
```

O comando sobrescreve os JSONs derivados em `src/data/`; revise o diff antes de aceitar as alterações. Evite corrigir manualmente apenas um JSON gerado, pois a próxima execução irá descartá-lo. Se surgir uma exceção editorial que não pertença aos dados de origem, documente-a e decida explicitamente se deve ser aplicada no gerador ou no formato-fonte.

`src/engine/cardEffects.ts` é a referência para determinar se uma carta não-monstro é jogável. A implementação é intencionalmente conservadora: magias usam `MAGIC_EFFECTS`; rituais dependem dos dados; armadilhas não são suportadas; cartas listadas em `UNSUPPORTED` não devem ser incluídas em decks executáveis sem implementar primeiro seu efeito e testes. Não confunda “existe no catálogo” com “comportamento implementado”.

A UI carrega recursos estáticos de `public/` por caminhos absolutos da raiz, como `/cards/...` e `/assets/...`. Ao adicionar ou renomear arquivos, atualize as referências e valide também o build e o service worker. O cache de imagens de carta está configurado em `vite.config.ts` com CacheFirst, até 800 imagens e expiração de 30 dias.

## IA

`src/ai/observation.ts` limita o estado que a IA enxerga, especialmente cartas ocultas do oponente. `decisionEngine.ts` gera e pontua jogadas, ataques e posições; `strategy.ts` contém funções heurísticas; `opponentAI.ts` executa um passo de cada vez ou um turno completo. Não faça a IA ler informação escondida do estado bruto: adicione campos à observação somente se forem legitimamente observáveis. Como o motor valida também ações da IA, trate `RuleError` e preserve a proteção de fim de turno em `stepAI()`.

## Testes e fluxo recomendado

A configuração Vitest está em `vite.config.ts`: ambiente Node e descoberta de `src/tests/**/*.test.ts`. A suíte atual cobre combate, fusões, efeitos, decks, dados, consultas, IA, fluxo de menu e efeitos visuais. `src/tests/helpers.ts` oferece `baseGame()`, `setup()`, `mon()`, `idOf()` e `asActive()` para montar estados determinísticos; use seeds fixas nos testes sempre que o RNG fizer parte do cenário.

Fluxo para uma mudança de regra:

1. Defina a regra e os casos de sucesso, rejeição e limites.
2. Implemente no módulo do motor apropriado e acrescente um teste em `src/tests/`.
3. Se a interface precisar expor a ação, atualize os tipos, o despacho e os componentes; mantenha as validações de autoridade no motor.
4. Se a IA puder usar a regra, atualize observação/estratégia e teste que ela não consulte dados ocultos.
5. Execute typecheck, testes e build; inspecione `git diff` para conferir arquivos gerados e recursos estáticos.

## Regras implementadas e limites atuais

As regras e efeitos devem ser confirmados no código e nos testes antes de assumir equivalência integral com o jogo original. Há suporte para fusões, equipamentos, rituais, estrelas guardiãs, terrenos, combate, LP, compra e condições de vitória; vários efeitos mágicos estão implementados em `cardEffects.ts`. O primeiro turno não permite ataque; a mão do jogador é mantida em cinco cartas; o motor usa 8000 LP. O modo acessível pelo menu inicia a demo contra Simon Muran (ID 1) com o deck inicial configurado no store.

Não há, neste snapshot, fluxo funcional de campanha, duelo livre, editor de deck ou persistência de progresso. Essas opções aparecem no menu como desabilitadas. A arquitetura de sessão de duelo é local; não pressuponha sincronização entre dispositivos ou salvamento entre recargas.

## PWA e implantação

`vite.config.ts` usa `vite-plugin-pwa`, registro `autoUpdate`, manifesto instalado na raiz e cache de imagens de carta. O build de produção é criado em `dist/` e pode ser inspecionado localmente com `npm run preview`. A hospedagem deve servir corretamente a SPA na rota `/` e os arquivos estáticos sob os caminhos utilizados pelo código. Mudanças de URL-base, rotas ou política de cache exigem revisão conjunta do manifesto, service worker, referências absolutas e configuração do host.

O precache é limitado a arquivos menores que 3 MiB e usa padrões de arquivo definidos na configuração. Imagens grandes podem ficar fora do precache inicial; as imagens `/cards/<n>.jpg` usam cache em tempo de execução. Ao mudar os padrões ou cache names, considere o comportamento de atualização para usuários com uma versão antiga instalada.

## Cuidados de manutenção

- Preserve tipagem estrita: `tsconfig.json` ativa `strict`, `noUnusedLocals`, `noUnusedParameters` e `noFallthroughCasesInSwitch`.
- Preserve determinismo do RNG (`src/utils/random.ts`) onde a reprodução do duelo ou os testes dependerem da seed.
- Para novos eventos de jogo, mantenha motor, `GameEvent`, textos em `src/ui/labels.ts`/`battleLabel.ts`, log e animação em sincronia.
- Para alterações em dados, use a fonte e o gerador corretos; revise os JSONs derivados no diff.
- Para efeitos novos, cubra alvos próprios/adversários, cartas viradas para baixo, cemitérios, turnos e condições de vitória conforme aplicável.
- Não faça `npm audit fix --force` sem revisão: na instalação de verificação foram reportadas 7 vulnerabilidades nas dependências (5 moderadas e 2 críticas), e uma atualização forçada pode introduzir breaking changes. Consulte `npm audit` e avalie atualizações com lockfile e testes.
- Mantenha o README e este guia atualizados quando a arquitetura, scripts, identidade do projeto ou funcionalidades mudarem.

## Licença e atribuição dos dados

`data-source/ygofm-gamedata/LICENSE` acompanha a licença do conjunto de dados normalizado de sg4e. Leia e preserve a atribuição e os termos aplicáveis antes de redistribuir ou modificar dados/fontes. A presença dessa licença não deve ser interpretada como concessão automática de direitos sobre marcas, imagens ou outros recursos de terceiros incluídos no projeto.
