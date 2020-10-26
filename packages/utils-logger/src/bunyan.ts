import Logger, {createLogger as createBunyanLogger, LogLevel, Stream} from 'bunyan';
import chalk, {Chalk} from 'chalk';
import {BufferedInfluxDB, createSyslogStream, SYSLOG_SCHEMA} from 'influx-syslog';
import mkdirp from 'mkdirp';
import {FILE_LOGS_PATH, INFLUXDB_URI, IS_PROD, IS_TEST, USE_FILE_LOGS, USE_INFLUX_LOGS} from 'src/config/env';
import through2 from 'through2';

interface LogObject {
  level: LogLevel;
  msg: string;
  name: string;
  pid: string;
  time: Date;
  hostname: string;
  v: number;
}

export const colorizeForLevel = (level: LogLevel): Chalk => {
  switch (level) {
    case Logger.TRACE:
      return chalk.gray;
    case Logger.DEBUG:
      return chalk.cyan;
    case Logger.INFO:
      return chalk.green;
    case Logger.WARN:
      return chalk.yellow;
    case Logger.ERROR:
      return chalk.bold.red;
    case Logger.FATAL:
      return chalk.white.bgRed.bold;
    default:
      return chalk.white;
  }
};

export const getColorizedMessageForLevel = (msg: string, level: LogLevel): string => {
  switch (level) {
    case Logger.TRACE:
      return chalk.gray(msg);
    // case Logger.DEBUG:
    //   return chalk.cyan;
    // case Logger.INFO:
    //   return chalk.green;
    // case Logger.WARN:
    //   return chalk.yellow;
    // case Logger.ERROR:
    //   return chalk.bold.red;
    // case Logger.FATAL:
    //   return chalk.white.bgRed.bold;
    default:
      return msg;
  }
};

export const getColorizedLevelLabel = (level: LogLevel): string => {
  switch (level) {
    case Logger.TRACE:
      return colorizeForLevel(level)('trace');
    case Logger.DEBUG:
      return colorizeForLevel(level)('debug');
    case Logger.INFO:
      return colorizeForLevel(level)(' info');
    case Logger.WARN:
      return colorizeForLevel(level)(' warn');
    case Logger.ERROR:
      return colorizeForLevel(level)('error');
    case Logger.FATAL:
      return colorizeForLevel(level)('fatal');
    default:
      return '';
  }
};

let influxSyslogStream;
if (USE_INFLUX_LOGS) {
  const influx = new BufferedInfluxDB(INFLUXDB_URI, {debounceWait: 1000});
  influx.addSchema(SYSLOG_SCHEMA);
  influxSyslogStream = createSyslogStream(influx);
}

export const createLogger = ({name = 'logger'}): Logger => {
  let isPristine = true;

  if (USE_FILE_LOGS) {
    mkdirp.sync(FILE_LOGS_PATH);
  }

  const streams: Array<Stream> = [
    {
      level: 'trace',
      type: 'raw',
      stream: through2.obj((chunkObj: LogObject, enc: string, callback: () => void) => {
        const {time, level, name, pid, msg} = chunkObj;
        const {facility = name, icon = ''} = chunkObj;
        const prefix = IS_PROD ? `${chalk.gray(time.toISOString())} - [${pid}] ` : '';
        let message = `${prefix}${icon} ${chalk.underline(facility)} - ${getColorizedLevelLabel(
          level as LogLevel
        )}: ${getColorizedMessageForLevel(msg, level as LogLevel)}`;
        if (isPristine) {
          message = `\n${chalk.white.bgBlack.bold('--- RESTART ---')}\n\n${message}`;
        }
        isPristine = false;
        console[IS_TEST ? 'log' : 'error'](message);
        callback();
      })
    }
  ];

  const fileStreams: Array<Stream> = [
    {
      level: 'info',
      type: 'file',
      // serializers: bunyan.stdSerializers,
      path: `${FILE_LOGS_PATH}/info.log`
      // period: '1d',
      // count: 30 // keep 30 back copies
    },
    {
      level: 'error',
      type: 'file',
      // serializers: bunyan.stdSerializers,
      path: `${FILE_LOGS_PATH}/error.log`
      // period: '1d',
      // count: 30 // keep 30 back copies
    }
  ];

  if (USE_FILE_LOGS) {
    streams.push(...fileStreams);
  }

  if (USE_INFLUX_LOGS) {
    streams.push({
      level: 'trace',
      type: 'raw',
      stream: influxSyslogStream
    });
  }

  return createBunyanLogger({name, streams});
};
