import chalk from 'chalk';
import Logger from 'bunyan';
import {toString} from 'lodash';
import {inspect as defaultInspect} from 'util';

import {createLogger} from './bunyan';
export {createLogger, chalk};

export const chalkString = (s: string) => chalk.green(`'${s}'`);
export const chalkStringArray = (a: Array<string>) => `[ ${a.map(chalkString).join(', ')} ]`;
export const chalkNumber = (n: number | string) => chalk.yellow(toString(n));
export const chalkJson = (s: unknown) => chalk.grey(JSON.stringify(s));
export const chalkBoolean = (b: boolean) => chalk.yellow(b ? 'true' : 'false');
export const chalkDate = (d: Date) => chalk.magenta(d.toISOString());

export const inspect = (maybeObject: object) =>
  defaultInspect(maybeObject, {compact: true, colors: true, depth: Infinity, breakLength: Infinity});

const logger: Logger = createLogger({});

export {Logger};
export default logger;
