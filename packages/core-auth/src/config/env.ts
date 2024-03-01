import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const MJ_SMS_TOKEN: string = process.env.MJ_SMS_TOKEN || '';
export const IS_DEV: boolean = NODE_ENV === 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';
export const BYPASS_AUTH_CHECKS: boolean = IS_TEST && PACKAGE_NAME !== '@joonca/core-auth';

export const EXPRESS_SESSION_SECRET: string = process.env.EXPRESS_SESSION_SECRET || (IS_TEST ? 'test' : '');
export const EXPRESS_COOKIE_DOMAIN: string | void = process.env.EXPRESS_COOKIE_DOMAIN;

export const JOONCA_JWT_SECRET: string = process.env.JOONCA_JWT_SECRET || (IS_TEST ? 'test' : '');
