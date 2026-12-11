# Online PvP — Eclipse of the Millennium

O modo Online PvP foi implementado diretamente sobre o motor de duelo existente. O projeto não cria um segundo conjunto de regras: o servidor importa `createGame` e `applyAction`, valida a ação no servidor e distribui snapshots versionados para os dois clientes.

## Etapa 1 — Infraestrutura e matchmaking

- Servidor WebSocket autoritativo em `server/authoritative-server.ts`.
- Fila FIFO com pareamento automático de dois jogadores.
- Identidade por aba, assentos `player`/`opponent`, salas em memória e token de retomada por assento.
- Validação de protocolo, tamanho de mensagem, identidade, deck de 40 cartas, limite de três cópias e cartas suportadas.
- Tela `OnlinePvpScreen` integrada ao menu principal.
- O deck ativo salvo no `collectionStore` é enviado ao entrar na fila.

Execução local:

```bash
npm run pvp:server
npm run dev
```

O cliente local usa `ws://127.0.0.1:8787/ws`. Em uma hospedagem, defina `VITE_PVP_WS_URL` para o endpoint WSS do servidor dedicado. A publicação estática da aplicação não inicia o WebSocket automaticamente.

## Etapa 2 — Integração com o motor de duelo

- `createGame` aceita opcionalmente `opponentDeck`, preservando a geração oficial de deck para partidas NPC.
- As ações `play`, `activateSet`, `setPosition`, `attack` e `endTurn` continuam passando pelo mesmo `applyAction` e pelas mesmas regras, fusões, efeitos, armadilhas, condições de vitória e eventos visuais.
- Cada ação leva `actionId` e `baseRevision`; ações repetidas são idempotentes e revisões antigas são rejeitadas.
- O servidor mantém o estado verdadeiro; cada cliente recebe uma perspectiva com o próprio lado normalizado como `player`.
- Mão e deck ocultos do adversário não são enviados ao cliente.
- O modo NPC continua usando o fluxo local e a IA existente.

## Etapa 3 — Finalização e testes

- Reconexão por token de sala durante a janela de 30 segundos.
- Socket substituído perde imediatamente a autoridade de entrada.
- Desconexão notifica o adversário e apresenta estado de reconexão.
- Resultados PvP usam a tela de resultado existente, sem conceder drops ou progresso de NPC.
- Ações inválidas são recusadas pelo servidor sem mutar o estado.
- Testes unitários cobrem os dois decks reais, protocolo, ocultação de informação e troca de perspectiva.
- Smoke test validado com dois clientes WebSocket reais: pareamento, assentos e snapshot após `endTurn`.

## Operação e capacidade

As salas são deliberadamente em memória: reiniciar o processo encerra as salas ativas. Para produção, execute o servidor atrás de TLS/WSS, limite de origem, reverse proxy com upgrade WebSocket e um gerenciador de processo. O endpoint HTTP do serviço responde com saúde, versão do protocolo, fila e número de salas.
