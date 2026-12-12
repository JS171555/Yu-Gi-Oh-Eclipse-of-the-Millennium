# Online PvP — Eclipse of the Millennium

O modo Online PvP reutiliza o motor de duelo existente. O servidor autoritativo importa `createGame` e `applyAction`, valida as ações no servidor e distribui snapshots versionados para os dois clientes. Não existe um segundo conjunto de regras para o modo online.

## Infraestrutura

O servidor WebSocket está em `server/authoritative-server.ts`. Ele implementa fila FIFO, pareamento automático, assentos `player`/`opponent`, salas, token de retomada, reconexão, ações idempotentes, revanche e encerramento explícito. O cliente envia o deck ativo salvo no `collectionStore`; o servidor valida o deck de 40 cartas, o limite de cópias e as cartas suportadas.

A entrada publicada na Vercel é `api/server.ts`, servida em `/api/server`. O arquivo `api/pvp-server.cjs` é o bundle Node autocontido do servidor e inclui o motor e os dados JSON necessários para evitar falhas de resolução de módulos no runtime serverless. Para regenerá-lo depois de alterar o servidor ou o motor, use:

```bash
npx esbuild server/authoritative-server.ts --bundle --platform=node --format=cjs --external:node:* --outfile=api/pvp-server.cjs
```

Localmente, use `npm run pvp:server` e `npm run dev`. O cliente local usa `ws://127.0.0.1:8787/ws`. Em produção, quando `VITE_PVP_WS_URL` não estiver definido, o cliente usa automaticamente `wss://<host>/api/server`.

## Hospedagem em servidor WebSocket persistente

Para usar um host Node.js persistente, configure o comando de início como `npm run pvp:server:standalone` e as variáveis `PVP_SERVER_MODE=standalone`, `PVP_HOST=0.0.0.0` e `PORT=<porta fornecida pelo host>`. Esse comando executa o bundle com Node, sem precisar de `tsx` no runtime. O servidor aceita `PORT` como fallback e escuta em todas as interfaces para que o proxy do provedor alcance o processo. O frontend deve ser compilado com `VITE_PVP_WS_URL=wss://<domínio-do-servidor>/ws`.

No primeiro deploy, execute uma única réplica do servidor: fila, sockets e salas continuam em memória desse processo. Uma reinicialização encerra os duelos ativos; múltiplas réplicas precisam de datastore/pub-sub compartilhado antes de ativar escala horizontal. Não remova o endpoint Vercel `/api/server` até confirmar que o frontend publicado está usando o novo endereço WSS.

## Integração com o motor

As ações `play`, `activateSet`, `setPosition`, `attack` e `endTurn` passam pelo mesmo `applyAction` e pelas mesmas regras, fusões, efeitos, armadilhas, condições de vitória e eventos visuais do modo NPC. Cada ação leva `actionId` e `baseRevision`; repetições são idempotentes e revisões antigas são recusadas. Cada cliente recebe sua própria perspectiva, com a mão e o deck ocultos do oponente. O modo NPC permanece local e continua usando a IA existente.

## Reconexão, saída e revanche

A reconexão usa token de sala durante uma janela de 30 segundos. Quando um socket é substituído, o socket antigo perde a autoridade de entrada. Uma desconexão é comunicada ao oponente; `session.leave` encerra explicitamente a sala. Após o resultado, ambos os jogadores precisam aceitar `duel.rematch`; quando os dois aceitam, a mesma sala é reiniciada com os decks originais e uma nova revisão.

## Publicação Vercel

O projeto Vercel é `forbidden-memories-duel`, com produção em `https://forbidden-memories-duel.vercel.app`. Fluid Compute está habilitado, a região padrão da função é `gru1` e o timeout padrão é 300 segundos. O projeto não possui variáveis de ambiente PvP: o endpoint é derivado do domínio e `VITE_PVP_WS_URL` é opcional.

A produção está sem SSO, enquanto previews permanecem protegidos. Isso permite testar duas abas anônimas no domínio canônico. Os deployments de produção recentes foram `READY`, e o último deployment validado usa o commit `773ffad`.

## Limitação atual de produção

As estruturas `queue`, `rooms` e `sockets` ainda são memória da instância Node. A documentação da Vercel não garante que duas conexões novas cheguem à mesma instância; o smoke test real confirmou isso: os dois WebSockets abriram, mas receberam `queue.waiting` na posição 1 em instâncias isoladas. Portanto, o endpoint WSS está acessível, mas matchmaking, salas, reconexão e revanche **não podem ser considerados garantidos em produção distribuída** enquanto não houver um datastore externo.

Para concluir a infraestrutura de produção, é necessário instalar uma integração Redis/Upstash na equipe Vercel e migrar fila, salas, presença, revisões e coordenação de mensagens para esse datastore, com pub/sub. O projeto atualmente não tem essa integração nem uma credencial Redis disponível. O smoke test local com dois WebSockets continua aprovado para partida, revanche, desconexão e sincronização; o teste distribuído de produção deve ser repetido depois da configuração do Redis.

## Validações executadas

`npm run typecheck`, `npm test -- --run` com 447 testes, `npm run build`, `git diff --check` e a compilação isolada da função Vercel passaram. O endpoint HTTPS público retornou 200 e duas conexões WSS abriram simultaneamente. O pareamento distribuído foi deliberadamente marcado como bloqueado pela ausência do datastore externo, em vez de declarar uma garantia que a arquitetura atual não oferece.
