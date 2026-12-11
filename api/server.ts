import { createPvpServer } from '../server/authoritative-server.ts';

export const config = { runtime: 'nodejs' };

const server = createPvpServer();
export default server;
