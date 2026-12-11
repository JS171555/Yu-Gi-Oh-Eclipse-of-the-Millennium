import { createPvpServer } from '../server/authoritative-server';

export const config = { runtime: 'nodejs' };

const server = createPvpServer();
export default server;
