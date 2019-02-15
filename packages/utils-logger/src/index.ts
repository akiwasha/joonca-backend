import chalk from 'chalk';
import Logger from 'bunyan';
import {toString} from 'lodash';

import {createLogger, setLoggerPrefix} from './bunyan';
export {createLogger, setLoggerPrefix, chalk};

export const chalkString = (s: string) => chalk.green(`'${s}'`);
export const chalkStringArray = (a: Array<string>) => `[ ${a.map(chalkString).join(', ')} ]`;
export const chalkNumber = (n: number) => chalk.yellow(toString(n));
export const chalkBoolean = (b: boolean) => chalk.yellow(b ? 'true' : 'false');
export const chalkDate = (d: Date) => chalk.magenta(d.toISOString());

const logger: Logger = createLogger({});

export default logger;
