export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_PROD: boolean = NODE_ENV === 'production';
export const IS_DEV: boolean = NODE_ENV === 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';

export const FILE_LOGS_PATH = `${process.cwd()}/tmp`;
export const INFLUXDB_URI = process.env.INFLUXDB_URI || '';
export const INFLUXDB_PASSWORD = process.env.INFLUXDB_PASSWORD || '';
export const LOKI_URI = process.env.LOKI_URI || 'https://Angel:Barrera@loki.barberine.fr';
export const USE_INFLUX_LOGS = IS_PROD && INFLUXDB_URI;
export const USE_FILE_LOGS = IS_DEV;
