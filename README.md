<div align="center">
  <img src="public/assets/menu/duel-title-logo.webp" alt="Logo de Yu-Gi-Oh! Eclipse of the Millennium" width="560" />
  <p><strong>Uma experiência de duelo de cartas para navegador, inspirada em Forbidden Memories.</strong></p>
  <p><strong>Status: demo jogável - projeto em desenvolvimento.</strong></p>
</div>

**Importante:** este repositório contém uma demo jogável, ainda em desenvolvimento. No momento, é possível montar o deck, iniciar um duelo demonstrativo contra Simon Muran e receber drops oficiais ao vencer. A autenticação e a sincronização são opcionais; o modo convidado continua disponível.

## Sobre o projeto

Yu-Gi-Oh! Eclipse of the Millennium recria no navegador a atmosfera dos duelos clássicos de *Yu-Gi-Oh! Forbidden Memories*, com um tabuleiro responsivo, cartas, animações e regras próprias executadas localmente no navegador.

O projeto é construído como uma aplicação client-side: a partida, as regras e a IA são processadas no próprio navegador. O Supabase é usado somente para autenticação opcional e sincronização individual do progresso; o Online PvP mantém seu servidor WebSocket separado.

## Contas e sincronização

Antes do menu principal, o jogador pode criar uma conta/entrar com e-mail, recuperar a senha, continuar com Google ou escolher **Jogar como convidado**. Ao entrar ou vincular o Google, o save local é mesclado com o save remoto, preservando cartas, vitórias e o deck já existente. Nas Configurações, convidados têm apenas o botão **Salvar dados com Google**; sem vínculo, o deck, coleção, vitórias e preferências continuam no `localStorage`.

O frontend usa somente a chave publicável do Supabase e a tabela `public.player_saves` aplica RLS com `auth.uid()`, de modo que cada usuário só lê e grava seu próprio save. Para desenvolvimento, copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Para ativar Google OAuth, habilite o provider Google no painel de Authentication e registre a URL do ambiente/deploy como redirect autorizado.

## O que já dá para experimentar

- Iniciar uma partida demonstrativa contra Simon Muran.
- Abrir **DECK** no menu principal para visualizar a coleção, adicionar, remover e organizar as cartas do deck atual.
- Jogar cartas e acompanhar o duelo em uma interface adaptada para telas pequenas e grandes.
- Experimentar combate, pontos de vida, fusões, equipamentos, rituais, terrenos e estrelas guardiãs, conforme as regras atualmente implementadas.
- Enfrentar uma IA que planeja o turno inteiro, busca jogadas letais e adapta a cautela ao estilo do oponente, acompanhando os eventos do duelo por animações e mensagens na interface.
- Vencer Simon Muran para receber uma carta da tabela oficial de drops dele, escolhida pelo rank POW/TEC do duelo.
- Voltar ao menu principal pela tela de resultado, com troca imediata do menu e abertura instantânea do editor de deck.
- Instalar a aplicação como PWA em navegadores compatíveis.

A disponibilidade de efeitos e regras varia de carta para carta; nem todo o conteúdo do catálogo tem comportamento implementado. A demo não representa ainda o jogo completo nem garante equivalência integral com o título original.

## Editor de deck e drops

O editor segue as regras de composição de *Forbidden Memories*: o deck usado no duelo tem exatamente 40 cartas, com no máximo 3 cópias de cada carta, e só pode usar cartas que o jogador possui e que o motor da demo consegue executar. A coleção começa com o deck inicial do aplicativo e cresce apenas com drops. As alterações são salvas automaticamente no `localStorage` somente quando o deck fica completo e válido; um deck incompleto permanece apenas na tela, o botão MENU informa quantas cartas faltam e mantém o editor aberto. Assim, o último deck válido continua salvo. Cartas obtidas e cópias acumuladas também ficam persistidas.

Cada vitória contra Simon Muran concede exatamente uma carta sorteada entre os três pools oficiais dele (`SAPow`, `BCD` e `SATec`, somando 2048 cada). O pool é definido pelo rank do duelo, calculado a partir de turnos, ataques eficazes, vitórias defensivas, jogadas viradas para baixo, fusões, equipamentos, magias, armadilhas, cartas restantes e LP final. Nenhuma carta fora da tabela oficial de Simon é dropada. Algumas cartas da tabela ainda não têm efeito implementado no motor; elas podem ser obtidas e aparecem na coleção, mas ficam marcadas como não jogáveis e não entram no deck.

O layout do editor é responsivo: no mobile em retrato, as cartas dropadas ficam na parte superior e o deck do jogador na parte inferior; no desktop (e em mobile na horizontal, para não esmagar as listas), o deck fica à esquerda e as cartas dropadas à direita. A interface não tem busca nem rótulos de ordenação: restam os filtros Drops/Todas e os seletores de ordenação. O menu principal, a seleção do Free Duel e o editor de deck abrem e fecham de forma imediata, sem animações de entrada ou saída; adicionar, remover ou limpar cartas também é instantâneo, sem timers. A seleção usa apenas transições curtas de cor, borda e opacidade. A tela de resultado respeita `prefers-reduced-motion`.

## Executar localmente

**Requisitos:** Node.js e npm em versões compatíveis com Vite 7.

```bash
git clone https://github.com/JS171555/Yu-Gi-Oh_Project.git
cd Yu-Gi-Oh_Project
npm install
npm run dev
```

O Vite exibirá no terminal o endereço local para abrir no navegador.

## Comandos úteis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento. |
| `npm run typecheck` | Verifica os tipos TypeScript. |
| `npm test` | Executa a suíte de testes uma vez. |
| `npm run test:watch` | Executa os testes em modo de observação. |
| `npm run build` | Verifica os tipos e gera o build de produção em `dist/`. |
| `npm run preview` | Serve localmente o build de produção. |
| `npm run data:build` | Reconstrói os dados derivados a partir das fontes do projeto. |

## Tecnologias

- React 19 e TypeScript
- Vite 7
- Zustand
- Tailwind CSS 4
- Vitest
- Vite PWA

## Estrutura do repositório

- `src/components/` — interface, tabuleiro, cartas e painéis do duelo.
- `src/engine/` — regras, combate, fusões, terrenos e fluxo da partida.
- `src/ai/` — observação do jogo e decisões do oponente.
- `src/store/` e `src/ui/` — estado da partida, estado visual e despacho de ações.
- `src/data/` — dados consumidos pela aplicação.
- `data-source/` — fontes dos dados e configuração do deck inicial.
- `src/tests/` — testes automatizados.
- `public/` — ícones, imagens de cartas e demais recursos estáticos.

Para informações detalhadas sobre arquitetura, dados, regras implementadas e manutenção, consulte o [Guia técnico](GUIA_TECNICO_MANUS.md).

## Licenças e marcas

A licença localizada em `data-source/ygofm-gamedata/LICENSE` aplica-se ao conjunto de dados indicado por esse arquivo. Ela não deve ser entendida como licença geral do código, das marcas, das cartas ou de outros recursos de terceiros. Verifique os termos aplicáveis antes de reutilizar ou redistribuir qualquer conteúdo.

Yu-Gi-Oh! e Forbidden Memories são marcas e propriedades de seus respectivos titulares. Este projeto é uma iniciativa independente e não é apresentado como produto oficial.
