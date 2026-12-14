<div align="center">
  <img src="public/assets/menu/duel-title-logo.webp" alt="Yu-Gi-Oh! Eclipse of the Millennium" width="560" />
  <h1>Yu-Gi-Oh! Eclipse of the Millennium</h1>
  <p>Uma experiência de duelos de cartas para navegador, inspirada em <em>Yu-Gi-Oh! Forbidden Memories</em>.</p>
  <p><strong>Demo jogável · Projeto em desenvolvimento</strong></p>
</div>

## Sobre o projeto

Yu-Gi-Oh! Eclipse of the Millennium é uma aplicação web de duelos de cartas com tabuleiro responsivo, coleção, editor de deck, fusões, equipamentos, rituais, IA e partidas PvP online.

A partida local é executada no navegador. O motor de jogo é determinístico e partilhado pelo duelo local, pela IA e pelo servidor PvP autoritativo. O Supabase fornece autenticação opcional e sincronização individual dos dados do jogador.

O projeto é uma iniciativa independente. Não é um produto oficial da Konami nem uma reprodução integral do jogo original.

## Estado atual

A aplicação está funcional como demo e continua em desenvolvimento. O menu principal disponibiliza Demo, Campaign, Free Duel, PvP Online, Deck, Configurações, Eventos Especiais e Sair. A campanha permanece indisponível.

O catálogo atual inclui 722 cartas, 25.146 entradas de fusão, 34 entradas de equipamento, 24 rituais e 41 duelistas ou pools de cartas.

## Funcionalidades

- Duelo local contra IA com regras de combate, pontos de vida, fusões, equipamentos, rituais, terrenos e condições de vitória.
- IA com execução de turnos e procura de jogadas válidas.
- Coleção de cartas com drops oficiais e editor de deck.
- Deck válido com exatamente 40 cartas e validação de propriedade das cartas.
- Interface responsiva para desktop e dispositivos móveis.
- Animações de entrada, apresentação de duelistas, cartas, ataques, fusões e resultados.
- Preferência de efeitos visuais e movimento reduzido.
- Instalação como PWA em navegadores compatíveis.
- Autenticação por e-mail, Google, recuperação de senha e modo convidado.
- Sincronização de coleção, progresso, deck, configurações e nome PvP por conta.
- PvP online com matchmaking, WebSocket, servidor autoritativo, reconexão e revanche.

## Conta e dados do jogador

O acesso autenticado é opcional. O jogador pode utilizar o modo convidado ou iniciar sessão com e-mail ou Google.

Os dados locais são limpos quando a sessão termina ou quando outra conta é autenticada. A nova conta é hidratada exclusivamente com o seu registo remoto. Isso evita que coleção, progresso, deck, configurações ou nome PvP de uma conta sejam misturados com os de outra.

O frontend utiliza apenas a chave publicável do Supabase. A tabela `public.player_saves` deve aplicar RLS com `auth.uid()` para limitar cada registo ao respetivo utilizador.

Para configurar a autenticação localmente:

```bash
cp .env.example .env.local
```

Preencha as variáveis abaixo:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Para utilizar o Google OAuth, ative o provider Google no painel do Supabase e configure a origem do ambiente local ou de produção como redirect autorizado.

## Executar localmente

### Requisitos

- Node.js compatível com Vite 7.
- npm.
- Um navegador moderno com suporte a módulos ES, WebSocket e APIs de armazenamento.

### Aplicação web

```bash
git clone https://github.com/JS171555/Yu-Gi-Oh-Eclipse-of-the-Millennium.git
cd Yu-Gi-Oh-Eclipse-of-the-Millennium
npm install
npm run dev
```

O Vite apresentará no terminal o endereço local da aplicação.

### Servidor PvP

O servidor de desenvolvimento PvP pode ser iniciado com:

```bash
npm run pvp:server
```

Para executar o bundle standalone:

```bash
npm run pvp:server:standalone
```

O cliente determina o endpoint pela seguinte ordem:

1. `VITE_PVP_WS_URL`, quando definida.
2. `wss://eclipse-pvp-server.onrender.com/ws`, em HTTPS.
3. `ws://127.0.0.1:8787/ws`, localmente.

## Variáveis do servidor PvP

| Variável | Função |
| --- | --- |
| `PVP_HOST` | Host de escuta do servidor. |
| `PVP_PORT` ou `PORT` | Porta de escuta do servidor. |
| `PVP_GRACE_MS` | Janela de tolerância para reconexão. O padrão é 300000 ms. |
| `PVP_HEARTBEAT_MS` | Intervalo do heartbeat. O padrão é 15000 ms. |
| `PVP_SERVER_MODE` | Deve ser `standalone` ao executar o bundle standalone. |

O servidor envia heartbeats a cada 15 segundos, considera um cliente inativo após 40 segundos e utiliza confirmação de ações com limite de 6 segundos. O cliente aplica backoff de reconexão entre 1 e 15 segundos, com até 15 tentativas agendadas.

## Comandos disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite. |
| `npm run typecheck` | Executa apenas o typecheck TypeScript. |
| `npm test` | Executa todos os testes uma vez. |
| `npm run test:watch` | Executa os testes em modo de observação. |
| `npm run build` | Executa o typecheck e gera o build de produção em `dist/`. |
| `npm run preview` | Serve localmente o build de produção. |
| `npm run data:build` | Reconstrói os dados derivados a partir das fontes do projeto. |
| `npm run pvp:server` | Inicia o servidor PvP TypeScript. |
| `npm run pvp:server:standalone` | Inicia o bundle standalone do servidor PvP. |

## Deploy

### Frontend na Vercel

O frontend é uma aplicação Vite estática. Configure o projeto para executar:

```bash
npm run build
```

Use `dist/` como diretório de saída. Defina na Vercel as variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e, quando necessário, `VITE_PVP_WS_URL`.

O repositório não contém `vercel.json` nem uma API serverless. O deploy deve tratar o PvP como um serviço WebSocket separado.

### Servidor PvP no Render

O Render deve executar o bundle standalone:

```bash
npm install
npm run pvp:server:standalone
```

Configure `PVP_HOST`, `PVP_PORT` ou `PORT`, `PVP_GRACE_MS`, `PVP_HEARTBEAT_MS` e `PVP_SERVER_MODE=standalone` conforme o ambiente. Depois do deploy, defina `VITE_PVP_WS_URL` no frontend para o endpoint WebSocket público, incluindo o caminho `/ws`.

O repositório não contém `render.yaml`, Dockerfile, Procfile ou API serverless. Essas configurações devem ser fornecidas pelo ambiente de deploy, quando forem necessárias.

## Arquitetura

```text
src/
├── ai/          Decisões e execução da IA
├── components/  Interface, tabuleiro, cartas, menus e painéis
├── data/        Dados derivados consumidos pela aplicação
├── engine/      Motor determinístico de duelo e regras
├── lib/         Integrações externas, incluindo Supabase
├── online/      Cliente WebSocket e protocolo PvP
├── store/       Estado global de autenticação, coleção, partida e configurações
├── tests/       Testes automatizados
├── types/       Tipos partilhados
└── ui/          Persistência local, fluxos visuais e utilitários de interface

server/
├── authoritative-server.ts  Fonte do servidor PvP autoritativo
└── pvp-server.cjs           Bundle standalone utilizado no Render

data-source/                 Fontes dos dados do jogo
public/                      Imagens, ícones, PWA e outros recursos estáticos
scripts/                     Scripts de geração e manutenção de dados
docs/                        Documentação específica do PvP
```

O motor em `src/engine/` é partilhado pelo cliente local, pela IA e pelo servidor PvP. Alterações no motor podem afetar simultaneamente regras locais, decisões da IA, validação de ações e partidas online.

## Testes e validação

A suíte atual contém 42 ficheiros e 506 testes. Execute:

```bash
npm test
npm run build
```

Os testes cobrem o motor de duelo, IA, fusões, drops, editor de deck, autenticação, menu, protocolo PvP, cartas ocultas, reconexão, ciclo de vida em iOS e servidor autoritativo.

Ao alterar autenticação, persistência ou o protocolo online, execute também os testes específicos correspondentes em `src/tests/` antes de publicar.

## Documentação técnica

O [Guia Técnico](GUIA_TECNICO_MANUS.md) descreve a arquitetura, os fluxos de ecrã, as mecânicas, as integrações, as configurações de deploy, os sistemas de animação, os problemas conhecidos e os procedimentos de manutenção.

A documentação do protocolo, reconexão e deploy do PvP está em [docs/ONLINE-PVP.md](docs/ONLINE-PVP.md).

## Licenças e marcas

A licença em `data-source/ygofm-gamedata/LICENSE` aplica-se ao conjunto de dados indicado por esse ficheiro. Ela não é uma licença geral do código, das marcas, das cartas ou dos recursos de terceiros.

`Yu-Gi-Oh!` e `Forbidden Memories` são marcas e propriedades dos respetivos titulares. Este projeto é independente e não é apresentado como produto oficial.
