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

// Databases

export const DB_NAME = process.env.DB_NAME || 'joonca';

export const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017';

export const REDIS_URI = process.env.REDIS_URI || 'redis://redis:6379';

// Others

export const EXPRESS_TRUST_PROXY = ['loopback', '172.32.0.0/12'];

export const EXPRESS_CORS_ORIGIN = [/localhost/, /127\.0\.0\.1/, /\.joonca\.com$/, /\.mgcrea\.io$/ /*, /^file:/*/];

export const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || '';

export const START_QUEUES: boolean = process.env.JOONCA_START_QUEUES === '1';
