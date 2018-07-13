import {createLogger, format, transports} from 'winston';
import {MESSAGE, LEVEL, SPLAT} from 'triple-beam';
import util from 'util';
import chalk from 'chalk';

export const LEVEL_TYPES = {
  FATAL: 'fatal',
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug',
  TRACE: 'trace'
};

export const LEVELS = {
  [LEVEL_TYPES.FATAL]: 0,
  [LEVEL_TYPES.ERROR]: 1,
  [LEVEL_TYPES.WARN]: 2,
  [LEVEL_TYPES.INFO]: 3,
  [LEVEL_TYPES.DEBUG]: 4,
  [LEVEL_TYPES.TRACE]: 5
};

// syslog logging level
/*
{
  emerg: 0,
  alert: 1,
  crit: 2,
  error: 3,
  warning: 4,
  notice: 5,
  info: 6,
  debug: 7
}
*/

// npm logging level
/*
{
  error: 0,
  warn: 1,
  info: 2,
  verbose: 3,
  debug: 4,
  silly: 5
}
*/

const colorizeLevel = level => {
  switch (level) {
    case LEVEL_TYPES.TRACE:
      return chalk.gray('trace');
    case LEVEL_TYPES.DEBUG:
      return chalk.cyan('debug');
    case LEVEL_TYPES.INFO:
      return chalk.green(' info');
    case LEVEL_TYPES.WARN:
      return chalk.yellow(' warn');
    case LEVEL_TYPES.ERROR:
      return chalk.bold.red('error');
    case LEVEL_TYPES.FATAL:
      return chalk.white.bgRed.bold('fatal');
    default:
  }
};

const logger = createLogger({
  level: 'info',
  format: format.json(),
  levels: LEVELS,
  transports: [
    //
    // - Write to all logs with level `info` and below to `combined.log`
    // - Write all logs error (and below) to `error.log`.
    //
    new transports.File({filename: 'error.log', level: 'error'}),
    new transports.File({filename: 'info.log'})
  ]
});

//
// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
//
if (process.env.NODE_ENV !== 'production') {
  let firstMessage = true;
  logger.add(
    new transports.Console({
      format: {
        transform: (info, options) => {
          const {message, level, ...otherInfo} = info;
          const timestamp = new Date().toISOString();
          const splat = otherInfo[SPLAT];
          const formattedMessage = splat ? util.format(message, ...splat) : message;
          info[MESSAGE] = `${chalk.gray(timestamp)} - ${colorizeLevel(level)} - ${formattedMessage}`;
          if (firstMessage) {
            info[MESSAGE] = `\n${chalk.white.bgBlack.bold('--- RESTART ---')}\n\n${info[MESSAGE]}`;
          }
          firstMessage = false;
          return info;
        }
      }
    })
  );
}

export default logger;
