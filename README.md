<div align="center">
  <img src="public/icons/icon-512.png" alt="Ícone de eclipse de Yu-Gi-Oh! Eclipse of the Millennium" width="160" />
  <h1>Yu-Gi-Oh! Eclipse of the Millennium</h1>
  <p><strong>Uma experiência de duelo de cartas para navegador, inspirada em Forbidden Memories.</strong></p>
  <p><strong>Status: demo jogável — projeto em desenvolvimento.</strong></p>
</div>

> **Importante:** este repositório contém uma demo jogável, ainda em desenvolvimento. No momento, é possível iniciar um duelo demonstrativo contra Simon Muran. Campanha, duelo livre, editor de deck e salvamento de progresso ainda não estão disponíveis.

## Sobre o projeto

Yu-Gi-Oh! Eclipse of the Millennium recria no navegador a atmosfera dos duelos clássicos de *Yu-Gi-Oh! Forbidden Memories*, com um tabuleiro responsivo, cartas, animações e regras próprias executadas localmente no navegador.

O projeto é construído como uma aplicação client-side: a partida, as regras e a IA são processadas no próprio navegador. Não há backend ou serviço de partidas online configurado neste repositório.

## O que já dá para experimentar

- Iniciar uma partida demonstrativa contra Simon Muran.
- Jogar cartas e acompanhar o duelo em uma interface adaptada para telas pequenas e grandes.
- Experimentar combate, pontos de vida, fusões, equipamentos, rituais, terrenos e estrelas guardiãs, conforme as regras atualmente implementadas.
- Enfrentar a IA do oponente e acompanhar os eventos do duelo por meio de animações e mensagens na interface.
- Instalar a aplicação como PWA em navegadores compatíveis.

A disponibilidade de efeitos e regras varia de carta para carta; nem todo o conteúdo do catálogo tem comportamento implementado. A demo não representa ainda o jogo completo nem garante equivalência integral com o título original.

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
