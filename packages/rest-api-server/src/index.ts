import log from '@joonca/utils-logger';
import {createServer} from 'http';
// @local
import {NODE_HOST, NODE_PORT, NODE_ENV} from './config/env';
import AppServer from './server';
// @types
import {AddressInfo} from 'net';

const IS_MAIN = require.main ? require.main.filename === __filename : false;
// d(require.main.filename);
const appServer = AppServer.create();
let app = appServer.app;

export const server = createServer(app);

export default app;

if (IS_MAIN) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  app.locals.start().then(() => {
    server.listen(NODE_PORT, NODE_HOST, () => {
      const {address, port} = <AddressInfo>server.address();
      log.info(`🚀 Express server successfully started, listening on "${address}:${port}"`);
    });
  });
}

if (module.hot) {
  module.hot.accept('./server', () => {
    server.removeListener('request', app);
    const newServer = AppServer.create();
    server.on('request', newServer.app);
    app = newServer.app;
  });
}
