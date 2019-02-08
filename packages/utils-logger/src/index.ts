import chalk from 'chalk';
import {toString} from 'lodash';
import {createLogger, setLoggerPrefix} from './bunyan';

export {createLogger, setLoggerPrefix, chalk};

export const chalkString = (s: string) => chalk.green(`'${s}'`);
export const chalkNumber = (n: number) => chalk.yellow(toString(n));
export const chalkBoolean = (b: boolean) => chalk.yellow(b ? 'true' : 'false');
export const chalkDate = (d: Date) => chalk.magenta(d.toISOString());

const logger = createLogger({});

export default logger;
