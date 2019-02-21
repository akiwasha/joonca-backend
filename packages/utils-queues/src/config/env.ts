import {name, version} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const RELEASE_NAME: string = `${PACKAGE_NAME}@${PACKAGE_VERSION}`;

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';

export const DB_NAME = process.env.DB_NAME || 'joonca';

export const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017';

export const MONGODB_ROOT_PASSWORD = process.env.MONGODB_ROOT_PASSWORD || '';

export const REDIS_URI = process.env.REDIS_URI_QUEUES || process.env.REDIS_URI || 'redis://redis:6379';

export const REDIS_PASSWORD = process.env.REDIS_PASSWORD_QUEUES || process.env.REDIS_PASSWORD || '';
