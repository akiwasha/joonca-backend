import express from 'express';
import {createServer} from 'http';
import authServer from '@joonca/auth-server/src';
import apiServer from '@joonca/api-server/src';
import storageServer from '@joonca/storage-server/src';
import queueServer, {startQueues} from '@joonca/queue-server/src';
// @locals
import log from './utils/logger';
import {NODE_HOST, NODE_PORT, NODE_ENV, START_QUEUES} from './config/env';
// import {name} from './../package.json';
// @types
import {AddressInfo} from 'net';

const REVERSE_PROXY_MAP = new Map([
  ['/api', apiServer],
  ['/auth', authServer],
  ['/storage', storageServer],
  ['/queue', queueServer]
]);

const app = express();
app.get('/', (req, res) => {
  res.json({ok: 1});
});
REVERSE_PROXY_MAP.forEach((child, route) => app.use(route, child));
export const server = createServer(app);

export default app;
if (process.argv.includes('start')) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  Promise.all(Array.from(REVERSE_PROXY_MAP.values()).map((app) => app.locals.start()))
    .then(() => {
      server.listen(NODE_PORT, NODE_HOST, () => {
        const {address, port} = <AddressInfo>server.address();
        log.info(`🚀 Express dev server successfully started, listening on "${address}:${port}"`);
      });
    })
    .then(() => {
      return startQueues().then(() => {
        log.info(`🚀 Queues started!`);
      });
    })
    .catch((err: Error) => {
      log.error(`💥 Express dev server failed to start with, error "${err.message}"`, err.stack);
      process.exit(1);
    });
}

// if (module.hot) {
//   module.hot.accept('./../../../packages/auth-server/src', () => {
//     d('hot ./server1');
//     // server.removeListener('request', app);
//     // const newServer = AppServer.create(appConfig);
//     // server.on('request', newServer.app);
//     // app = newServer.app;
//   });
//   module.hot.accept('@joonca/auth-server/src', () => {
//     d('hot ./server');
//     // server.removeListener('request', app);
//     // const newServer = AppServer.create(appConfig);
//     // server.on('request', newServer.app);
//     // app = newServer.app;
//   });
// }
