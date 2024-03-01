import {resolve} from 'path';
import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const FIXTURES_PATH: string = resolve(`${__dirname}../../../test/fixtures`);
// Databases
export const REDIS_URI = process.env.REDIS_URI || 'redis://redis:6379';
export const REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';
// Others
export const USER_AGENT: string = `${name}@${version}`;

export const JOONCA_API_ENDPOINT: string = process.env.JOONCA_API_ENDPOINT || 'http://joonca-release-api.joonca';
export const JOONCA_AUTH_ENDPOINT: string = process.env.JOONCA_AUTH_ENDPOINT || 'http://joonca-release-auth.joonca';
export const JOONCA_ADMIN_API_KEY: string = process.env.JOONCA_ADMIN_API_KEY || '';

export const APP_URL_PREFIX = 'joonca://';
