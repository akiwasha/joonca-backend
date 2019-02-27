import {name, version} from '../../package.json';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const USER_AGENT: string = `${PACKAGE_NAME}@${PACKAGE_VERSION}`;
export const JOONCA_API_ENDPOINT: string = process.env.JOONCA_API_ENDPOINT || 'http://joonca-api';
export const JOONCA_ADMIN_API_KEY: string = process.env.JOONCA_ADMIN_API_KEY || '';
