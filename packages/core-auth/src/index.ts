import config from './config/app';
import sessions from './routers/sessions';
import workers from './routers/workers';

const routers = {sessions, workers};

export {config, routers};
