import Logger, {createLogger as createBunyanLogger, LogLevel} from 'bunyan';
import through2 from 'through2';
import chalk from 'chalk';

export const colorizeLevel = (level: LogLevel) => {
  switch (level) {
    case Logger.TRACE:
      return chalk.gray('trace');
    case Logger.DEBUG:
      return chalk.cyan('debug');
    case Logger.INFO:
      return chalk.green(' info');
    case Logger.WARN:
      return chalk.yellow(' warn');
    case Logger.ERROR:
      return chalk.bold.red('error');
    case Logger.FATAL:
      return chalk.white.bgRed.bold('fatal');
    default:
  }
};

let modulePrefix = '';
export const setLoggerPrefix = (prefix: string) => {
  modulePrefix = prefix;
};

export const createLogger = ({name = 'logger'}) => {
  let isPristine = true;
  return createBunyanLogger({
    name,
    streams: [
      {
        level: 'trace',
        type: 'raw',
        stream: through2.obj((chunkObj: LogObject, enc: string, callback: () => void) => {
          const {time, level, name, pid, msg} = chunkObj;
          let message = `${chalk.gray(time.toISOString())} - ${modulePrefix}${colorizeLevel(level)}: ${chalk.underline(
            name
          )} [${pid}] - ${msg}`;
          if (isPristine) {
            message = `\n${chalk.white.bgBlack.bold('--- RESTART ---')}\n\n${message}`;
          }
          isPristine = false;
          console.log(message);
          callback();
        })
      },
      {
        level: 'info',
        type: 'file',
        // serializers: bunyan.stdSerializers,
        path: 'tmp/info.log'
        // period: '1d',
        // count: 30 // keep 30 back copies
      },
      {
        level: 'error',
        type: 'file',
        // serializers: bunyan.stdSerializers,
        path: 'tmp/error.log'
        // period: '1d',
        // count: 30 // keep 30 back copies
      }
    ]
  });
};
