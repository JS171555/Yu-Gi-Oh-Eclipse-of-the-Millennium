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
