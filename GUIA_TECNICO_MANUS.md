# Guia técnico — Yu-Gi-Oh Eclipse of the Millennium

Este documento descreve a estrutura atualmente existente no repositório e serve como referência para manutenção, correções e desenvolvimento de funcionalidades. O projeto está em desenvolvimento: a interface apresenta uma demo jogável, editor de deck, drops oficiais e Free Duel com Simon Muran e Iona. Campanha e modo online continuam desabilitados.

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

Antes de enviar uma alteração, rode `npm run typecheck`, `npm test` e `npm run build`. Em uma instalação verificada durante a elaboração deste guia, os três passaram e os 415 testes passaram. O build exibiu um aviso de bundle JavaScript acima de 500 kB; considere code splitting se a interface e os recursos continuarem crescendo.

## Mapa do repositório

- `src/App.tsx`: composição das telas e transição entre menu, editor de deck, entrada de duelo, arena e resultado.
- `src/components/`: componentes React da interface — menu, arena, cartas, slots, painéis, tela de resultado e efeitos de cena.
- `src/engine/`: regras determinísticas da partida, sem responsabilidade de apresentação.
- `src/ai/`: observação do oponente e avaliação/escolha de ações.
- `src/store/gameStore.ts`: estado de partida e integração do store com motor e IA.
- `src/store/collectionStore.ts`: coleção persistida, drops acumulados, deck válido, rascunho do editor e validação de propriedade.
- `src/components/DeckEditor.tsx`: editor responsivo da coleção e do deck, com salvamento automático.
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
- `duelRank.ts`: pontuação POW/TEC do duelo e escolha do pool oficial de recompensa.
- `drops.ts`: sorteio da carta de drop no pool oficial do duelista e montagem da recompensa.
- `queries.ts`: consultas derivadas para regras e interface.

Mantenha as validações no motor. Um componente não deve alterar diretamente o estado de jogo para “forçar” uma jogada; deve montar uma ação tipada e encaminhá-la por `dispatchPlayer()` ou pelo store. Erros esperados de regras devem usar `RuleError`, para que `tryAction()` apresente feedback sem encerrar a aplicação.

### Ações, estado e eventos

Os contratos principais estão em `src/types/game.ts`. `GameAction` representa as entradas (jogar, ativar carta baixada, mudar posição, atacar e encerrar turno); `GameEvent` comunica efeitos resultantes da ação (compra, fusão, invocação, dano, destruição, etc.). Para uma regra nova, verifique se precisa de novo tipo de ação ou evento, implemente sua validação no motor e cubra a mudança com testes. A camada visual usa `lastEvents` e `prevGame` para narrar/animar resultados.

O estado durável do duelo pertence a `GameState` e `PlayerState`. O estado visual não deve ser colocado no motor: `uiStore` é deliberadamente separado para seleção de cartas, painel, foco, animações, mensagens e histórico visual.

### Interface e animações

`src/App.tsx` organiza as etapas da experiência; `TitleScreen.tsx` abre o menu, `DeckEditor.tsx` monta a coleção/deck, e `Arena.tsx`, `FieldSide.tsx`, `MonsterSlot.tsx`, `SpellSlot.tsx`, `Hand.tsx` e `ActionPanel.tsx` compõem o campo e a interação. `ResultOverlay.tsx` apresenta o rank, a carta dropada e as ações de revanche e retorno ao menu. `src/ui/actions.ts` é o ponto central para despachar ações humanas e iniciar efeitos visuais associados. `src/index.css` concentra a maior parte dos estilos; `src/duel-field.css` contém estilos específicos do campo; `src/controls.css` é importado por último em `src/main.tsx` e aplica o sistema visual unificado dos controles sobre as duas camadas anteriores.

O duelo usa o mesmo cenário da introdução narrativa do oponente como plano de fundo. `ArenaScenery.tsx` escolhe `temple-night-simon.webp` para Simon e `iona-atlantis-desktop.webp`/`iona-atlantis-mobile.webp` para Iona, com troca responsiva por `picture`; a camada fica em `z-index: 0`, atrás do véu de entrada (`z-index: 1`) e dos layouts (`z-index: 2`). Essa ordem preserva a animação de materialização e rotação do tabuleiro sobre o véu. `App.tsx` e `SimonIntro.tsx` reutilizam as constantes `IONA_DUEL_SCENERY` e `SIMON_DUEL_SCENERY` para manter diálogo e duelo sincronizados. No mobile, os painéis de status usam fundo translúcido para deixar o cenário perceptível sem prejudicar a leitura.

No editor, o DOM mantém a coleção antes do deck para leitores de tela e testes; o CSS usa `order` para colocar o deck à esquerda no desktop e a coleção acima no mobile em retrato (breakpoint de 899 px). Em mobile na horizontal com altura até 520 px, o layout passa para duas colunas para manter as listas utilizáveis. Preserve essas ordens ao alterar o layout. As cartas usam chaves estáveis por cópia (`carta-n`), de modo que remover uma carta preserve os componentes das demais. O editor não possui busca; a coleção é filtrada pelas abas Drops/Todas e classificada pelos seletores compactos, sem rótulos visuais.

A camada `controls.css` define botões primários em ouro polido, secundários em obsidiana e ações destrutivas em carmesim, com biséis, brilho de foco, varredura de luz no hover e resposta de pressão. Ela também unifica abas do editor, cartas da mão, cartas do campo, seletor de posição/estrela, painel de ação, faixa central, barras de LP e tela de resultado. O menu usa botões centralizados sem ícones; as barras laterais dos botões e as divisórias horizontais dos cabeçalhos do editor, do painel de ação, do resultado e do diálogo foram neutralizadas com bordas transparentes para preservar o espaçamento. No mobile, os controles compactos de monstro e de jogada mantêm o ícone e exibem um rótulo curto para preservar a legibilidade. O ataque direto usa alerta carmesim e pulsação discreta, desligada por completo em `prefers-reduced-motion`. Todos os `data-testid`, handlers e estados do motor permanecem inalterados.

Ao adicionar animações, mantenha-as desacopladas das regras: uma falha ou ausência de efeito visual não deve desfazer uma ação já aceita pelo motor. Respeite as preferências de movimento reduzido quando introduzir novas transições e preserve os atributos `data-testid` utilizados pelos testes. A tela de resultado usa as transições `screen-enter`/`screen-exit`; o menu (principal e Free Duel) e o editor de deck são a exceção deliberada: abrem e fecham de forma imediata, sem coreografia de entrada, para eliminar atrasos e trabalho de composição. O botão de retorno do resultado é ícone-only no mobile e mostra “Voltar ao menu” a partir de 768 px; ele chama `gameStore.leaveGame()`, que limpa a partida e o `uiStore` antes de voltar ao menu.

O menu principal e o Free Duel são estáticos: o logo usa apenas uma sombra fixa, os modos não têm entrada escalonada, aura, reflexo mascarado ou varredura de luz, e os cards de duelista não se deslocam no hover. A seleção é comunicada por borda dourada, barra lateral e uma camada quente que surgem com transições curtas de cor e opacidade; o estado de pressão usa a mesma camada e um sombreado interno. Não reintroduza filtros animados, `mix-blend-mode` ou deslocamentos no hover: o custo deve ficar restrito a pintura de cor e opacidade em elementos pequenos.

O editor de deck segue o mesmo princípio: não há animação de entrada/saída da tela, `backdrop-filter` no cabeçalho, `will-change`, animação 3D de banimento, partículas ou aura ao adicionar cartas. Adicionar, remover e limpar são aplicados no mesmo clique, sem timers; o feedback fica restrito à borda dourada e à opacidade das linhas e dos cards, com transições de 140 ms. As listas usam `contain: layout paint` e as artes são carregadas com `loading="lazy"` e `decoding="async"`.

O Free Duel exibe Simon e Iona somente depois de seus respectivos desbloqueios. Cada card mantém seu próprio contador persistido: `simon-defeat-count` e `iona-defeat-count` em `localStorage`. Saves antigos que só tinham o booleano de desbloqueio são migrados como uma vitória. `recordSimonVictory()` e `recordIonaVictory()` atualizam apenas o contador do oponente correspondente; não compartilhe o estado de vitórias entre os dois cards.

## Dados de cartas e recursos

Os dados utilizados durante o jogo são importados estaticamente de `src/data/`. Eles incluem 722 cartas, 25.146 entradas de fusão, 40 duelistas, 24 rituais, alvos de equipamento, pools de deck e os três pools oficiais de drops de cada duelista. `src/data/index.ts` expõe `db`, com buscas por ID, deck, fusão, equipamento, ritual e drops (`getDropPool`, `getDropPools`).

As fontes normalizadas vêm de `data-source/ygofm-gamedata/`; `scripts/build-data.mjs` converte esses arquivos para os formatos esperados pelo runtime e valida, entre outros pontos, referências de cartas, pools de deck e de drops somando 2048 e deck inicial com 40 cartas. O gerador produz `drops.json` com os pools `SAPow`, `BCD` e `SATec` de cada duelista. Para alterar o deck inicial, edite `data-source/app/starter-deck.json`. Para atualizar dados de origem, altere os arquivos de `data-source/ygofm-gamedata/`. Depois rode:

```bash
npm run data:build
git diff -- src/data
npm test
```

O comando sobrescreve os JSONs derivados em `src/data/`; revise o diff antes de aceitar as alterações. Evite corrigir manualmente apenas um JSON gerado, pois a próxima execução irá descartá-lo. Se surgir uma exceção editorial que não pertença aos dados de origem, documente-a e decida explicitamente se deve ser aplicada no gerador ou no formato-fonte.

`src/engine/cardEffects.ts` é a referência para determinar se uma carta não-monstro é jogável. A implementação é intencionalmente conservadora: magias usam `MAGIC_EFFECTS`; rituais dependem dos dados; armadilhas não são suportadas; cartas listadas em `UNSUPPORTED` não devem ser incluídas em decks executáveis sem implementar primeiro seu efeito e testes. Não confunda “existe no catálogo” com “comportamento implementado”.

A UI carrega recursos estáticos de `public/` por caminhos absolutos da raiz, como `/cards/...` e `/assets/...`. Ao adicionar ou renomear arquivos, atualize as referências e valide também o build e o service worker. O cache de imagens de carta está configurado em `vite.config.ts` com CacheFirst, até 800 imagens e expiração de 30 dias.

## IA

`src/ai/observation.ts` limita o estado que a IA enxerga, especialmente cartas ocultas do oponente. `decisionEngine.ts` gera e pontua jogadas, ataques e posições; `strategy.ts` contém funções heurísticas; `opponentAI.ts` executa um passo de cada vez ou um turno completo.

O planejamento é feito no turno inteiro. `planAttacks` usa programação dinâmica com memoização sobre a máscara de defensores e a de atacantes já usados para escolher a melhor combinação de ataques, diretos e trocas: prioriza letalidade, guarda monstros fortes para dano direto quando o campo pode ser limpo, pondera o dano recebido conforme os LP (mais defensivo abaixo de 2500), penaliza o risco de armadilha e a exposição de quem sai da defesa. Antes de gastar a jogada, `decidePlay` simula a consequência de cada candidata (invocação, ritual, equipamento, dano, cura, remoção, terreno) e soma ao valor material o plano de ataques que ela viabiliza; se o plano atual já é letal, a IA ataca primeiro. `decideNextAction` converte em defesa virada para baixo apenas monstros ameaçados que não fazem parte do plano.

As heurísticas se adaptam ao que é público: o palpite de defesa oculta cresce com o turno, o tamanho da mão e a frequência de fusões do oponente; o risco de armadilha considera quantas mágicas estão baixadas e aprende pelo histórico (`faceDownPlays` e `trapsTriggered`), elevando a cautela contra quem dispara muitas armadilhas e reduzindo-a diante de blefes. `Observation.foe.stats` expõe somente esses contadores públicos. Não faça a IA ler informação escondida do estado bruto: adicione campos à observação somente se forem legitimamente observáveis. Como o motor valida também ações da IA, trate `RuleError` e preserve a proteção de fim de turno em `stepAI()`.

## Plano futuro — modo de duelo online

Este plano descreve trabalho futuro; o modo online ainda não está implementado e esta seção, por si só, não altera o comportamento do jogo. A meta é permitir login por email ou Google, salvar dados vinculados à conta no Supabase e permitir que um anfitrião crie uma sala, compartilhe um ID, aguarde um segundo participante e inicie um duelo PvP usando o motor existente. Priorize uma versão pequena, segura e testável; ranking e recursos sociais ficam fora do primeiro escopo.

### Arquitetura-alvo

- Manter React, TypeScript, Vite, a interface da arena e os módulos de regras sempre que possível. Reutilizar `GameAction`, `GameEvent`, validações de cartas e regras de `src/engine/`; não duplicar regras no cliente ou no servidor.
- Usar Supabase Auth para contas com email/senha e Google OAuth. Tratar o `auth.uid()` como identidade do proprietário dos dados persistentes; perfis públicos devem guardar somente informações necessárias à interface, nunca credenciais ou tokens de sessão.
- Usar Postgres do Supabase para coleção, deck(s), progresso e preferências persistentes por conta. Toda tabela com dados de usuário deve ter chave de proprietário e Row Level Security (RLS) habilitada, com políticas que restrinjam leitura/alteração ao próprio `auth.uid()`. Validar no servidor dados e decks recebidos; RLS é uma camada de isolamento de dados, não substitui validação de regras do duelo.
- Definir como migrar a coleção e o deck existentes em `localStorage` para a conta na primeira autenticação e como resolver divergências entre dispositivos. Não sobrescrever silenciosamente dados mais recentes; manter estado local útil para modo offline, se isso for aprovado, e especificar precedência, sincronização e recuperação.
- Acrescentar um serviço de salas e partidas com comunicação em tempo real (WebSocket ou transporte gerenciado equivalente). O servidor é a autoridade: mantém o estado canônico, valida turno e participante, chama `applyAction()`/`tryAction()` e só então publica o resultado.
- Supabase Realtime pode ser avaliado para presença/notificações de sala e transporte de atualizações, sujeito a teste de permissões e escala. Broadcast/Realtime e políticas de banco não tornam o navegador uma autoridade confiável: ações devem ser validadas por serviço de jogo confiável antes de alterar o estado oficial. Nunca distribuir `service_role` ou segredo de servidor no cliente.
- Separar a regra de criação de partidas PvP da preparação atual contra duelistas da IA. Criar a partida com os dois decks enviados pelos participantes, validá-los no servidor usando as regras existentes e mapear as identidades para lados canônicos estáveis. Cada cliente deve receber uma projeção que apresenta o próprio lado como “Você”, independentemente de ter criado ou entrado na sala.
- Tratar o estado de rede/sala e a conexão separadamente do `uiStore`. Adaptar o `gameStore` por uma interface de partida local/remota, para que `dispatchPlayer()` possa encaminhar ações ao servidor no modo online e continuar despachando localmente no modo atual.
- Não depender de estado de sala somente em memória se o serviço operar com múltiplas instâncias. Persistir ou coordenar estado, presença e associação da sala; alternativamente, restringir explicitamente o primeiro protótipo a uma única instância e aceitar que salas ativas possam ser perdidas em reinicializações.

### Fases de implementação

1. **Preparar autenticação e dados de usuário.** Configurar projeto Supabase, Auth com email/senha e Google OAuth, URLs de retorno/redirect e fluxo de verificação de email, login, logout, recuperação de senha e sessão expirada. Definir migrações versionadas para perfil mínimo, coleção, decks e progresso; ativar RLS desde a criação e testar acesso cruzado entre duas contas. Planejar a importação inicial de `localStorage`, sincronização entre dispositivos e resolução de conflito sem perda de dados.
2. **Preparar motor e contratos PvP.** Criar uma API de inicialização PvP que receba nomes/decks dos dois lados, determine o primeiro turno com aleatoriedade gerada no servidor e inicialize RNG sem expor seed/estado interno ao navegador. Confirmar que o motor não depende de um `duelistId` real para preparar o segundo deck. Manter `GameState` canônico no servidor e testar partidas PvP sem interface, cobrindo ações válidas, inválidas, alternância de turnos, condições de vitória e simetria entre os lados.
3. **Criar salas e presença.** Implementar estados explícitos `waiting`, `ready`, `in-game`, `finished` e `expired`; geração de ID não sequencial, ingresso por ID, limite de dois jogadores, validação do segundo ingresso, expiração de salas vazias e cancelamento/saída. Associar cada participante autenticado à própria identidade Supabase sem expor email nas salas. O anfitrião aguarda; ao entrar o adversário, ambos confirmam decks válidos e a partida começa. Definir limites de tempo e política para desconexão antes de iniciar.
4. **Adicionar protocolo de tempo real e autoridade.** Definir mensagens versionadas para criar/entrar/sair, pronto, ação, estado inicial/projeção, eventos, erro de regra, reconexão e resultado. Toda ação deve ser ligada a uma identidade autenticada verificada no servidor e incluir sequência/revisão esperada; verificar sala, participação, fase, turno, formato e limite de frequência, rejeitando ações repetidas, atrasadas ou inválidas. Processar ações de modo serial por sala para impedir condições de corrida.
5. **Filtrar informação privada.** Nunca enviar `GameState` bruto. Criar uma função de projeção por jogador, com testes de não vazamento: a própria mão é visível; a mão adversária e a ordem/identidade do deck permanecem ocultas; cartas viradas para baixo não revelam identidade, efeitos ou metadados; cemitérios, campo aberto, LP, turno e eventos são expostos conforme as regras do jogo. Não enviar seed, RNG, IDs internos de sessão ou estado oculto em eventos/logs. Tratar mensagens do cliente como entrada não confiável.
6. **Integrar a interface sem bifurcar regras.** Acrescentar entrada “Online”, telas de login/cadastro e recuperação de acesso, tela de criar/aguardar sala e formulário para informar o ID; mostrar estado da conexão, adversário presente e ações de copiar/compartilhar ID. Reutilizar arena, cartas, animações, painel e tela de resultado. Em modo online, apresentar o lado local corretamente, desativar ações durante envio/validação e renderizar animações a partir de `GameEvent` confirmados pelo servidor, nunca de resultados previstos pelo cliente.
7. **Reconexão e encerramento.** Usar um token de retomada aleatório e revogável, separado do ID público da sala e vinculado à sessão autenticada. Ao reconectar, confirmar que o participante pertence à sala e entregar a projeção mais recente com número de revisão. Definir prazo de reconexão, abandono/concessão, empate ou derrota por desconexão e limpeza da sala. Tornar ações e encerramento idempotentes para que reconexão/reenvio não duplique jogadas, vitórias, drops ou efeitos.
8. **Testes, operação e liberação gradual.** Adicionar testes unitários para salas/projeções/protocolo e RLS, testes de integração com duas contas autenticadas e cenários de isolamento, desconexão, atraso, mensagens inválidas e ações concorrentes. Testar mobile/desktop, latência e atualização/reentrada da página. Instrumentar erros sem registrar mãos, decks ocultos, tokens ou credenciais. Liberar primeiro em ambiente de teste e depois como opção explícita, preservando duelo local e IA.

### Decisões a fechar antes da implementação

- Quais dados serão persistidos na conta Supabase (perfil mínimo, coleção, decks, progresso e/ou histórico de partidas) e quais permanecerão somente locais? Definir formato, migração do `localStorage`, estratégia de conflito/offline, retenção e exclusão de conta/dados antes de criar as tabelas.
- Quais URLs de domínio e retorno serão autorizadas para login por email e Google, e como serão configurados verificação de email, recuperação de senha e ambientes de desenvolvimento/produção? Chaves públicas Supabase podem ser usadas no cliente apenas com RLS correta; `service_role`, OAuth secrets e outras credenciais privadas ficam exclusivamente no servidor/ambiente seguro.
- Qual mecanismo executará a autoridade do duelo e qual canal distribuirá atualizações? Supabase será a plataforma de Auth e persistência; avaliar Realtime para presença/entrega, mas selecionar separadamente o componente que valida cada ação de jogo antes de aceitá-la. Definir limites, escala e custos antes da escolha final.
- Qual é a regra de desempate/iniciativa do primeiro turno em PvP? Deve ser aleatória e imparcial, decidida no servidor.
- Duelos online concederão drops/progresso? Recomendação inicial: não conceder drops da campanha/Free Duel, nem permitir que um cliente registre vitórias localmente; decidir e desenhar proteção contra abuso antes de habilitar recompensas competitivas.
- Como serão tratados abandono, perda prolongada de conexão, reinício do serviço e desconexão durante animações? As regras e tempos devem ser definidos antes de apresentar o modo como competitivo.

### Critérios mínimos para considerar o MVP pronto

- Dois navegadores independentes conseguem criar/entrar em sala, validar decks e jogar até o resultado, com a mesma regra do motor local.
- O servidor rejeita ação fora do turno, ação de pessoa não autenticada/associada à sala, versão antiga, reenvio duplicado e estado de jogo inválido; ambas as telas convergem para a mesma revisão após cada ação aceita.
- Duas contas de teste não conseguem ler ou modificar os dados persistentes uma da outra; políticas RLS são testadas para usuário autenticado, usuário não autenticado e acesso cruzado.
- Testes automatizados demonstram que mãos, decks, seed e identidade de cartas cobertas do adversário não vazam por estado, eventos, mensagens de erro ou logs.
- Uma atualização ou queda de conexão não permite controlar o participante adversário, duplicar jogadas ou retomar uma sala alheia; a interface comunica espera, reconexão e encerramento.
- O modo local contra IA, Free Duel, coleção, recompensas locais existentes e experiência mobile continuam funcionando sem depender do serviço online.

## Testes e fluxo recomendado

A configuração Vitest está em `vite.config.ts`: ambiente Node e descoberta de `src/tests/**/*.test.ts`. A suíte atual cobre combate, fusões, efeitos, decks, dados, consultas, IA, fluxo de menu, efeitos visuais, drops oficiais, rank POW/TEC e editor de deck. `src/tests/victoryPaths.test.ts` percorre todos os duelistas e valida as vitórias por LP zerado (ataque direto, batalha e magia), deck-out e Exodia, além da derrota e da resiliência quando a recompensa não pode ser registrada. `src/tests/helpers.ts` oferece `baseGame()`, `setup()`, `mon()`, `idOf()` e `asActive()` para montar estados determinísticos; use seeds fixas nos testes sempre que o RNG fizer parte do cenário.

Os testes do editor usam `renderToStaticMarkup` para inspecionar o markup inicial. Lembre que o snapshot de servidor do Zustand não reflete mutações feitas no store depois da criação; para drops e persistência, teste as ações do store diretamente ou valide o comportamento no navegador.

Fluxo para uma mudança de regra:

1. Defina a regra e os casos de sucesso, rejeição e limites.
2. Implemente no módulo do motor apropriado e acrescente um teste em `src/tests/`.
3. Se a interface precisar expor a ação, atualize os tipos, o despacho e os componentes; mantenha as validações de autoridade no motor.
4. Se a IA puder usar a regra, atualize observação/estratégia e teste que ela não consulte dados ocultos.
5. Execute typecheck, testes e build; inspecione `git diff` para conferir arquivos gerados e recursos estáticos.

## Regras implementadas e limites atuais

As regras e efeitos devem ser confirmados no código e nos testes antes de assumir equivalência integral com o jogo original. Há suporte para fusões, equipamentos, rituais, estrelas guardiãs, terrenos, combate, LP, compra e condições de vitória; vários efeitos mágicos estão implementados em `cardEffects.ts`. O primeiro turno não permite ataque; a mão do jogador é mantida em cinco cartas; o motor usa 8000 LP. O modo acessível pelo menu inicia a demo contra Simon Muran (ID 1).

### Deck e coleção

O editor é aberto pelo botão **DECK** do menu e não possui botão **Salvar** nem busca: cada adição, remoção, restauração ou limpeza altera o rascunho em memória, mas só o persiste quando ele tem 40 cartas válidas. Nesse momento o rascunho também vira o `deck` usado por `startGame()`. Um deck incompleto não é salvo e bloqueia a saída: o botão **MENU** informa quantas cartas faltam e mantém o editor aberto, preservando o último deck válido no armazenamento. Rascunhos incompletos deixados por versões antigas são descartados no carregamento. As regras aplicadas por `validateDeck()`/`validateCollectionDeck()` são: exatamente 40 cartas, no máximo 3 cópias por carta, somente cartas possuídas e somente cartas com efeito suportado pelo motor. A coleção inicial é derivada do deck inicial, de modo que todas as cópias desse deck continuam disponíveis. `collectionStore` mantém `owned`, `drops` (histórico, com duplicatas), `deck` e `draftDeck` em `localStorage` na chave `yugioh-eclipse:collection:v1`.

Algumas cartas da tabela oficial de Simon não têm efeito implementado (por exemplo, armadilhas). Elas podem ser dropadas e aparecem na coleção com o aviso “NÃO JOGÁVEL NA DEMO”, mas o editor e o início do duelo recusam incluí-las. Não remova essa validação sem implementar e testar os efeitos correspondentes.

### Drops e rank

`drops.json` contém somente os pools de recompensa documentados em `data-source/ygofm-gamedata/droppool.json`. `drawDropCard()` replica o sorteio original com `rand() % 2048` e percorre a tabela de probabilidades; `rollVictoryDrop()` calcula o rank e escolhe o pool `SAPow`, `BCD` ou `SATec` do oponente da partida. A vitória concede exatamente uma carta: `gameStore.commitResult()` usa `rewardAwarded` para impedir duplicação e passa `state.opponentId` para `collectionStore.addDrop()`, que rejeita IDs fora da tabela oficial daquele oponente. Nunca use a tabela de Simon como padrão ao validar a vitória contra outro duelista, como Iona.

O estado de vitória é aplicado antes do sorteio/registro do drop. A concessão da recompensa fica em um bloco protegido: se os dados do pool estiverem indisponíveis ou inconsistentes, a partida continua encerrada como vitória, sem recompensa, e o erro é registrado no console para diagnóstico. Essa separação cobre LP zerado por ataque direto, batalha ou magia, além de deck-out e Exodia; nenhuma falha de recompensa pode desfazer o resultado do motor.

O rank parte de 50 pontos e soma os modificadores de vitória, turnos, ataques eficazes, vitórias defensivas, jogadas viradas para baixo, fusões, equipamentos, magias puras, armadilhas, cartas restantes no deck e LP final. O total é limitado a 0–101 antes de mapear para as dez faixas oficiais (S/A POW, B/C/D POW ou TEC, S/A TEC). As estatísticas ficam em `GameState.stats` e são registradas pelo motor; ao adicionar novas ações, mantenha a contagem correspondente e um teste.

O progresso é local ao navegador. Não há, neste snapshot, campanha, duelo livre, modo online nem sincronização de coleção entre dispositivos. O editor e a tela de resultado são responsivos; valide alterações de layout em pelo menos um viewport móvel e um desktop.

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
