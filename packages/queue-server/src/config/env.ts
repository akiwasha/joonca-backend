import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_DEBUG: boolean = process.env.NODE_DEBUG
  ? process.env.NODE_DEBUG !== 'disabled'
  : process.env.NODE_ENV === 'development';

export const NODE_HOST: string = process.env.NODE_HOST || '0.0.0.0';

export const NODE_PORT: number = Number(process.env.NODE_PORT) || 3000;

export const NODE_ENV: string = process.env.NODE_ENV || 'development';

export const IS_DEV: boolean = NODE_ENV === 'development';
export const IS_PROD: boolean = NODE_ENV === 'production';

export const SHOULD_START: boolean = process.argv.includes('start') && !process.argv.includes('--dev');

// Databases

export const DB_NAME = process.env.DB_NAME || 'joonca';

export const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017';

export const MONGODB_ROOT_PASSWORD = process.env.MONGODB_ROOT_PASSWORD || '';

// Redis
export const REDIS_URI = process.env.REDIS_URI_QUEUES || process.env.REDIS_URI || 'redis://redis:6379';
export const REDIS_PASSWORD = process.env.REDIS_PASSWORD_QUEUES || process.env.REDIS_PASSWORD || '';

// Others

export const EXPRESS_TRUST_PROXY = ['loopback', 'linklocal', 'uniquelocal'];

export const EXPRESS_CORS_ORIGIN = [/localhost/, /127\.0\.0\.1/, /\.joonca\.com$/, /\.mgcrea\.io$/ /*, /^file:/*/];

export const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || '';

export const IVALIS_BRIDGE_CRON = process.env.IVALIS_BRIDGE_CRON || '*/5 * * * *';
export const WARDEN_SERVICE_CRON = process.env.WARDEN_SERVICE_CRON || '*/5 * * * *';
