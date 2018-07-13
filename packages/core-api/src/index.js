import {createServer} from 'http';
import log from '@core/utils-logger';

import {NODE_HOST, NODE_PORT, NODE_ENV} from 'config/env';
import app from './server';

const server = createServer(app);
let currentApp = app;

log.info(`Express server starting on "${NODE_HOST}:${NODE_PORT}" in "${NODE_ENV}" mode ...`);
server.listen(NODE_PORT, NODE_HOST, () => {
  const {address, port} = server.address();
  log.info(`Express server successfully started, listening on "${address}:${port}"`);
});

if (module.hot) {
  module.hot.accept('./server', () => {
    server.removeListener('request', currentApp);
    server.on('request', app);
    currentApp = app;
  });
}
