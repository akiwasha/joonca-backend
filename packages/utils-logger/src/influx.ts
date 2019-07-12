// @see https://dzone.com/articles/writing-logs-directly-to-influxdb
// @see https://node-influx.github.io/manual/tutorial.html#express-response-times-example
// @see https://node-influx.github.io/class/src/index.js~InfluxDB.html

import {INFLUXDB_URI} from './config/env';
import {createSyslogStream, SYSLOG_SCHEMA, BufferedInfluxDB} from 'influx-syslog';

const INFLUXDB_DATABASE = 'joonca_logs';
const influx = new BufferedInfluxDB(
  {host: INFLUXDB_URI, database: INFLUXDB_DATABASE, schema: [SYSLOG_SCHEMA]},
  {debounceWait: 1000}
);
export const influxSyslogStream = createSyslogStream(influx);
