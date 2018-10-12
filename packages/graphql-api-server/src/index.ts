import log from '@joonca/utils-logger';
import {createServer} from 'http';
import {AddressInfo} from 'net';

import {NODE_HOST, NODE_PORT, NODE_ENV, IS_MAIN} from './config/env';
import AppServer from './server';

const appServer = AppServer.create();
let currentApp = appServer.app;

const server = createServer(currentApp);

export default server;

if (IS_MAIN) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  (async () => {
    await appServer.bootstrap();
    server.listen(NODE_PORT, NODE_HOST, () => {
      const {address, port} = <AddressInfo>server.address();
      log.info(`🚀 Express server successfully started, listening on "${address}:${port}"`);
    });
  })();
}

if (module.hot) {
  module.hot.accept('./server', () => {
    server.removeListener('request', currentApp);
    const newServer = AppServer.create();
    server.on('request', newServer.app);
    currentApp = newServer.app;
  });
}
