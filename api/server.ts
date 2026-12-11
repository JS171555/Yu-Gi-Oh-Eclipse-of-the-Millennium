// @ts-ignore — bundle CommonJS gerado para a função Node da Vercel.
import bundle from './pvp-server.cjs';

export const config = { runtime: 'nodejs' };

const server = (bundle as { createPvpServer: () => import('node:http').Server }).createPvpServer();
export default server;
