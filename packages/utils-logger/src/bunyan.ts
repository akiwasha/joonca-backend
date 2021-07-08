import Logger, {createLogger as createBunyanLogger, LogLevel, Stream} from 'bunyan';
import chalk, {Chalk} from 'chalk';
import got, {HTTPError} from 'got/dist/source';
import {BunyanLogObject} from 'influx-syslog/lib/adapters/bunyan';
import {SyslogLevel} from 'influx-syslog/lib/adapters/syslog';
import {debounce, toString} from 'lodash';
import mkdirp from 'mkdirp';
import {FILE_LOGS_PATH, IS_PROD, IS_TEST, LOKI_URI, NODE_ENV, USE_FILE_LOGS} from 'src/config/env';
import through2 from 'through2';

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

// let influxSyslogStream;
// if (USE_INFLUX_LOGS) {
//   const influx = new BufferedInfluxDB(INFLUXDB_URI, {debounceWait: 1000});
//   influx.addSchema(SYSLOG_SCHEMA);
//   influxSyslogStream = createSyslogStream(influx);
// }

export const createLogger = ({name = 'logger'}): Logger => {
  let isPristine = true;

  if (USE_FILE_LOGS) {
    mkdirp.sync(FILE_LOGS_PATH);
  }

  const streams: Array<Stream> = [
    {
      level: 'trace',
      type: 'raw',
      stream: through2.obj((chunkObj: BunyanLogObject, enc: string, callback: () => void) => {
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

  // if (USE_INFLUX_LOGS) {
  //   streams.push({
  //     level: 'trace',
  //     type: 'raw',
  //     stream: influxSyslogStream
  //   });
  // }
  if (LOKI_URI && !IS_TEST) {
    const lokiClient = got.extend({
      prefixUrl: LOKI_URI,
      responseType: 'json'
    });
    const lokiBuffer: BunyanLogObject[] = [];
    const debouncedLokiPush = debounce(
      async () => {
        const values = lokiBuffer.slice().map((logObject: BunyanLogObject) => {
          const {time, level, msg, facility} = logObject;
          return [
            `${time.getTime()}000000`,
            `app=${facility} lvl=${getSyslogSeverityLevel(level)} msg="${msg.replace(/"/g, "'")}"`
          ];
        });
        // Prevent "entry out of order" rejections
        values.sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10));
        try {
          const {appname: name, facility: component, pid} = lokiBuffer[0];
          await lokiClient.post('loki/api/v1/push', {
            json: {
              streams: [
                {stream: {name, instance: `${name}-${NODE_ENV}`, component, env: NODE_ENV, pid: `${pid}`}, values}
              ]
            }
          });
          lokiBuffer.splice(0, values.length);
        } catch (err) {
          if (err instanceof HTTPError) {
            const {response} = err;
            d({LOKI_URI, body: response.body});
            if (response.statusCode === 400 && toString(response.body).includes('entry out of order')) {
              // Drop "entry out of order" entries
              lokiBuffer.splice(0, values.length);
            }
          }
        }
      },
      2000,
      {maxWait: 10000}
    );
    streams.push({
      level: 'trace',
      type: 'raw',
      stream: through2.obj((chunkObj: BunyanLogObject, _enc: string, callback: () => void) => {
        lokiBuffer.push(chunkObj);
        debouncedLokiPush();
        callback();
      })
    });
  }

  return createBunyanLogger({name, streams});
};

export const getSyslogSeverityLevel = (level: Logger.LogLevel): SyslogLevel => {
  switch (level) {
    case Logger.TRACE:
      return 'debug';
    case Logger.DEBUG:
      return 'debug';
    case Logger.INFO:
      return 'info';
    case Logger.WARN:
      return 'warning';
    case Logger.ERROR:
      return 'err';
    case Logger.FATAL:
      return 'crit';
    default:
      throw new Error(`Unhandled log level=${level}`);
  }
};
