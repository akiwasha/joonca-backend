export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = process.env.npm_package_name || '';
export const MJ_SMS_TOKEN: string = process.env.MJ_SMS_TOKEN || '';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';
export const BYPASS_AUTH_CHECKS: boolean = IS_TEST && PACKAGE_NAME !== '@joonca/core-auth';

export const EXPRESS_SESSION_SECRET: string = process.env.EXPRESS_SESSION_SECRET || (IS_TEST ? 'test' : '');
export const EXPRESS_COOKIE_DOMAIN: string | void = process.env.EXPRESS_COOKIE_DOMAIN;
