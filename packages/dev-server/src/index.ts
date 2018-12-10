import express from 'express';
import {createServer} from 'http';
import authServer from '@joonca/auth-server/src';
import apiServer from '@joonca/api-server/src';
import storageServer from '@joonca/storage-server/src';
// @locals
import log from './utils/logger';
import {NODE_HOST, NODE_PORT, NODE_ENV} from './config/env';
// import {name} from './../package.json';
// @types
import {AddressInfo} from 'net';

const REVERSE_PROXY_MAP = new Map([['/api', apiServer], ['/auth', authServer], ['/storage', storageServer]]);

const app = express();
// REVERSE_PROXY_MAP.forEach((app, route) => app.use(route, app));
app.use('/api', apiServer);
app.use('/auth', authServer);
app.use('/storage', storageServer);
export const server = createServer(app);

export default app;
if (process.argv.includes('start')) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  // Promise.all(Array.from(REVERSE_PROXY_MAP.values()).map(app => app.locals.start()))
  Promise.all([authServer.locals.start(), apiServer.locals.start(), storageServer.locals.start()])
    .then(() => {
      server.listen(NODE_PORT, NODE_HOST, () => {
        const {address, port} = <AddressInfo>server.address();
        log.info(`🚀 Express dev server successfully started, listening on "${address}:${port}"`);
      });
    })
    .catch((err: Error) => {
      log.error(`💥 Express dev server failed to start with, error "${err.message}"`, err.stack);
      process.exit(1);
    });
}

if (module.hot) {
  module.hot.accept('./../../../packages/auth-server/src', () => {
    d('hot ./server1');
    // server.removeListener('request', app);
    // const newServer = AppServer.create(appConfig);
    // server.on('request', newServer.app);
    // app = newServer.app;
  });
  module.hot.accept('@joonca/auth-server/src', () => {
    d('hot ./server');
    // server.removeListener('request', app);
    // const newServer = AppServer.create(appConfig);
    // server.on('request', newServer.app);
    // app = newServer.app;
  });
}
