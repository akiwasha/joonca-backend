import chalk from 'chalk';
import Logger from 'bunyan';
import {toString} from 'lodash';
import {inspect as defaultInspect} from 'util';

import {createLogger} from './bunyan';
export {createLogger, chalk};

export const chalkString = (s: unknown): string => chalk.green(`'${s}'`);
export const chalkStringArray = (a: Array<unknown>): string => `[ ${a.map(chalkString).join(', ')} ]`;
export const chalkNumber = (n: unknown): string => chalk.yellow(toString(n));
export const chalkJson = (s: unknown): string => chalk.grey(JSON.stringify(s));
export const chalkBoolean = (b: unknown): string => chalk.yellow(b ? 'true' : 'false');
export const chalkDate = (d: Date): string => chalk.magenta(d.toISOString());
export const chalkError = (e: unknown): string => {
  if (e instanceof Error) {
    return chalk.red(`${e.name} ${e.message}`);
  } else {
    return chalkString(e);
  }
};

export const inspect = (maybeObject: unknown): string =>
  defaultInspect(maybeObject, {compact: true, colors: true, depth: Infinity, breakLength: Infinity});

const logger: Logger = createLogger({});

export {Logger};
export default logger;
