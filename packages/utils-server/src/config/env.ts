export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_DEV: boolean = NODE_ENV === 'development';
export const IS_PROD: boolean = NODE_ENV === 'production';

export const NODE_DEBUG: boolean = process.env.NODE_DEBUG
  ? process.env.NODE_DEBUG !== 'disabled'
  : process.env.NODE_ENV === 'development';

export const NODE_HOST: string = process.env.NODE_HOST || '0.0.0.0';
export const NODE_PORT: number = Number(process.env.NODE_PORT) || 3000;

// Webpack

export const PACKAGE_NAME = global.__PACKAGE_NAME__ || '?';

export const PACKAGE_VERSION = global.__PACKAGE_VERSION__ || '?';

export const GIT_COMMIT_HASH = global.__GIT_COMMIT_HASH__ || '?';

export const GIT_COMMIT_DATE = global.__GIT_COMMIT_DATE__ || '?';

export const BUILD_DATE = global.__BUILD_DATE__ || '?';

export const RELEASE_NAME = `${PACKAGE_NAME}@${PACKAGE_VERSION}`;

// Databases

export const DB_NAME = process.env.DB_NAME || 'joonca';

export const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017';

export const MONGODB_ROOT_PASSWORD = process.env.MONGODB_ROOT_PASSWORD || '';

export const REDIS_URI = process.env.REDIS_URI || 'redis://redis:6379/1';

export const REDIS_URI_QUEUES = process.env.REDIS_URI_QUEUES || 'redis://redis:6379/2';

export const REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';

// Others

export const EXPRESS_TRUST_PROXY = ['loopback', 'linklocal', 'uniquelocal'];

const EXPRESS_CORS_ORIGINS = {
  test: [/localhost/, '127.0.0.1'],
  development: [/localhost/, '127.0.0.1', 'http://127.0.0.1:9000'],
  staging: [/localhost/, '127.0.0.1', /(app\.|admin\.|)?beta\.joonca\.com$/],
  production: [/(app\.|admin\.|)?joonca\.com$/]
};

export const EXPRESS_CORS_ORIGIN = EXPRESS_CORS_ORIGINS[NODE_ENV as keyof typeof EXPRESS_CORS_ORIGINS];

export const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || '';
