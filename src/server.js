import http from 'node:http';
import { env } from './config/env.js';
import { requestListener } from './app.js';

const server = http.createServer(requestListener);

server.listen(env.port, () => {
  process.stdout.write(`Servidor rodando em http://localhost:${env.port}\n`);
});
