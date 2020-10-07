import {resolve} from 'path';
import {createServer as createHttpServer} from 'http';
import {createServer} from '@joonca/utils-server';
import {NODE_HOST, NODE_PORT, NODE_ENV, SHOULD_START} from './config/env';
import {name, version} from './../package.json';
import log from './utils/logger';

import {start as startQueues, stop as stopQueues} from './queues';
import {models} from './models';
import routers from './routers';
import stages from './stages';

// @types
import {AddressInfo} from 'net';

const appConfig = {name, version, rootDir: resolve(`${__dirname}/..`), routers, models, stages, log};
const appServer = createServer(appConfig);
let app = appServer.app;

const httpServer = createHttpServer(app);

export default app;

export {startQueues, stopQueues};

if (SHOULD_START) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  app.locals
    .start()
    .then(() => {
      httpServer.listen(NODE_PORT, NODE_HOST, () => {
        const {address, port} = <AddressInfo>httpServer.address();
        log.info(`🚀 Express server successfully started, listening on "${address}:${port}"`);
      });
    })
    .then(() =>
      startQueues().then(() => {
        log.info(`🚀 Queues started!`);
      })
    )
    .catch((err: Error) => {
      log.error(`💥 Express server failed to start with, error "${err.message}"`, err.stack);
      process.exit(1);
    });
}

// if (module.hot) {
//   module.hot.accept('./server', () => {
//     httpServer.removeListener('request', app);
//     const newServer = createServer(appConfig);
//     httpServer.on('request', newServer.app);
//     app = newServer.app;
//   });
// }
