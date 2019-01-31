import chalk from 'chalk';
import {createLogger, setLoggerPrefix} from './bunyan';

export {createLogger, setLoggerPrefix, chalk};

const logger = createLogger({});

export default logger;
