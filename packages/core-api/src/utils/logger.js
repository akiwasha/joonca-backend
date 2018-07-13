import {createLogger, format, transports} from 'winston';
import {MESSAGE, LEVEL, SPLAT} from 'triple-beam';
import util from 'util';
import chalk from 'chalk';

const myCustomLevels = {
  levels: {
    fatal: 0,
    error: 1,
    warn: 2,
    info: 3,
    debug: 4,
    trace: 5
  },
  colors: {
    fatal: 0,
    error: 1,
    warn: 2,
    info: 3,
    debug: 4,
    trace: 5
  }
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

const logger = createLogger({
  level: 'info',
  format: format.json(),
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
  logger.add(
    new transports.Console({
      format: {
        transform: (info, options) => {
          const {message, level, ...otherInfo} = info;
          console.dir({message, level, otherInfo, options});
          console.dir(otherInfo[SPLAT]);
          info[MESSAGE] = util.format(message, ...otherInfo[SPLAT]);
          // {level, message}
          return info;
        }
      }
    })
  );
}

export default logger;
