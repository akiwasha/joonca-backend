// @see https://dzone.com/articles/writing-logs-directly-to-influxdb
// @see https://node-influx.github.io/manual/tutorial.html#express-response-times-example
// @see https://node-influx.github.io/class/src/index.js~InfluxDB.html

import {FieldType, InfluxDB} from 'influx';
import {getSyslogSeverityLevel, SEVERITY_LEVEL_VALUES} from './syslog';
import stripAnsi from 'strip-ansi';
import through2 from 'through2';
import {debounce, padStart} from 'lodash';
import {parse} from 'url';
import {INFLUXDB_URI} from './config/env';

// const INFLUX_DATABASE = 'express_response_db';
const INFLUX_DATABASE = 'joonca_logs';

const SYSLOG_SCHEMA = {
  measurement: 'syslog',
  fields: {
    version: FieldType.INTEGER,
    severity_code: FieldType.INTEGER,
    facility_code: FieldType.INTEGER,
    timestamp: FieldType.INTEGER,
    procid: FieldType.STRING,
    // msgid: FieldType.STRING,
    message: FieldType.STRING
    // sdid: FieldType.BOOLEAN
  },
  tags: ['severity', 'facility', 'host', 'hostname', 'appname']
};

// export const influx = new InfluxDB({
//   host: 'influxdb.beta.joonca.com',
//   port: 443,
//   protocol: 'https',
//   // options: {
//   //   rejectUnauthorized: false
//   // },
//   database: INFLUX_DATABASE,
//   username: 'admin',
//   password: '4qSJH96nxB',
//   schema: [SYSLOG_SCHEMA]
// });

export const asSyslogInputPoint = logObject => {
  const {time, level, name, pid, msg, hostname, v} = logObject;
  const {appname = 'app', facility = name, version = v} = logObject;
  const severity = getSyslogSeverityLevel(level);
  const tags = {severity, facility, hostname, host: hostname, appname};
  const timestamp = `${time.getTime()}000000`;
  const fields = {
    version: 1,
    severity_code: SEVERITY_LEVEL_VALUES[severity],
    facility_code: 14, // console
    timestamp,
    procid: pid,
    message: stripAnsi(msg)
  };
  return {
    measurement: 'syslog',
    tags,
    fields
  };
};

class InfluxBuffer {
  stack = [];
  influx: InfluxDB = null;
  constructor(uri, {interval = 5 * 1000, options}) {
    const {protocol = 'http:', hostname = '127.0.0.1', port = '8086', pathname = 'syslog', auth, ...other} = parse(uri);

    const influxOptions = {
      host: hostname,
      port: parseInt(port, 10),
      protocol: protocol.slice(0, -1),
      database: pathname.slice(1),
      schema: [SYSLOG_SCHEMA],
      options
    };
    if (auth) {
      const [username, password] = auth.split(':');
      Object.assign(influxOptions, {username, password});
    }

    // d({influxOptions});
    this.influx = new InfluxDB(influxOptions);
    this.debouncedFlush = debounce(this.flush, interval, {maxWait: interval});
  }
  push(point) {
    this.stack.push(point);
    this.debouncedFlush();
  }
  flush() {
    const flushedStack = this.stack.splice(0, this.stack.length);
    // Compute unique timestamps
    const {stack: uniqFlushedStack} = flushedStack.reduce(
      (soFar, value) => {
        const timestamp = value.fields.timestamp.slice(0, -6) * 1;
        if (timestamp === soFar.lastTimestamp) {
          soFar.currentNanoSecond += 1;
        } else {
          soFar.currentNanoSecond = 0;
        }
        value.timestamp = `${timestamp}${padStart(soFar.currentNanoSecond.toString(), 6, '0')}`;
        soFar.stack.push(value);
        soFar.lastTimestamp = timestamp;
        return soFar;
      },
      {stack: [], lastTimestamp: 0, currentNanoSecond: 0}
    );
    this.influx
      .writePoints(uniqFlushedStack)
      .then(() => {})
      .catch((err: Error) => {
        // Restore stack
        this.stack.unshift(...flushedStack);
        console.error(`Error saving data to InfluxDB! ${err.stack}`);
      });
  }
  debouncedFlush() {}
}

const buffer = new InfluxBuffer(INFLUXDB_URI, {interval: 1 * 1000});

export const influxSyslogStream = through2.obj((chunkObj: LogObject, enc: string, callback: () => void) => {
  // d({chunkObj});
  const syslogPoint = asSyslogInputPoint(chunkObj);
  buffer.push(syslogPoint);
  callback();
});

// influx
//   .getDatabaseNames()
//   .then(names => {
//     d({names});
//     if (!names.includes(INFLUX_DATABASE)) {
//       return influx.createDatabase(INFLUX_DATABASE);
//     }
//   })
//   .catch(err => {
//     d(err.name, err.message);
//   });
