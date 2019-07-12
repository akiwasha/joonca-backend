// @see https://dzone.com/articles/writing-logs-directly-to-influxdb
// @see https://node-influx.github.io/manual/tutorial.html#express-response-times-example
// @see https://node-influx.github.io/class/src/index.js~InfluxDB.html

import {INFLUXDB_URI} from './config/env';
import {createSyslogStream, SYSLOG_SCHEMA, BufferedInfluxDB} from 'influx-syslog';

const influx = new BufferedInfluxDB(INFLUXDB_URI, {debounceWait: 1000});
influx.addSchema(SYSLOG_SCHEMA);
export const influxSyslogStream = createSyslogStream(influx);
