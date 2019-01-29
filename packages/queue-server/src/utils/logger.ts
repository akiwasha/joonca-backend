import logger, {setLoggerPrefix} from '@joonca/utils-logger';
import {name} from './../../package.json';

setLoggerPrefix(`🚚 ${name.split('/')[1]} - `);
export default logger;
