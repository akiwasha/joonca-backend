// @see https://dzone.com/articles/writing-logs-directly-to-influxdb
// @see https://node-influx.github.io/manual/tutorial.html#express-response-times-example
// @see https://node-influx.github.io/class/src/index.js~InfluxDB.html

import {INFLUXDB_URI} from './config/env';
import {createSyslogStream, SYSLOG_SCHEMA, BufferedInfluxDB} from 'influx-syslog';

const influx = new BufferedInfluxDB(INFLUXDB_URI, {debounceWait: 1000});
influx.addSchema(SYSLOG_SCHEMA);
export const influxSyslogStream = createSyslogStream(influx);

/*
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
*/
