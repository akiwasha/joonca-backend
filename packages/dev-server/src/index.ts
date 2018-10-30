import express from 'express';
import {createServer} from 'http';
import authServer from '@joonca/auth-server/src';
import restServer from '@joonca/rest-api-server/src';
// @locals
import log from './utils/logger';
import {NODE_HOST, NODE_PORT, NODE_ENV} from './config/env';
// import {name} from './../package.json';
// @types
import {AddressInfo} from 'net';

const app = express();
app.use('/rest', restServer);
app.use('/auth', authServer);
export const server = createServer(app);

export default app;
if (process.argv.includes('start')) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  Promise.all([authServer.locals.start(), restServer.locals.start()]).then(() => {
    server.listen(NODE_PORT, NODE_HOST, () => {
      const {address, port} = <AddressInfo>server.address();
      log.info(`🚀 Express server successfully started, listening on "${address}:${port}"`);
    });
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
