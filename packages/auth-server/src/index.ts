import {resolve} from 'path';
import {createServer} from 'http';
// @local
import log, {setLoggerPrefix} from './utils/logger';
import {NODE_HOST, NODE_PORT, NODE_ENV} from './config/env';
import AppServer from './server';
import {name} from './../package.json';

setLoggerPrefix(`🚓 ${name.split('/')[1]} - `);
// @types
import {AddressInfo} from 'net';

const appConfig = {rootDir: resolve(`${__dirname}/..`)};
const appServer = AppServer.create(appConfig);
let app = appServer.app;

export const server = createServer(app);

export default app;
if (process.argv.includes('start')) {
  log.info(`⏳ Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
  app.locals.start({dropDatabase: NODE_ENV === 'development'}).then(() => {
    server.listen(NODE_PORT, NODE_HOST, () => {
      const {address, port} = <AddressInfo>server.address();
      log.info(`🚀 Express server successfully started, listening on "${address}:${port}"`);
    });
  });
}

if (module.hot) {
  module.hot.accept('./server', () => {
    server.removeListener('request', app);
    const newServer = AppServer.create(appConfig);
    server.on('request', newServer.app);
    app = newServer.app;
  });
}
