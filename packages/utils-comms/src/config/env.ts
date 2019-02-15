import assert from 'assert';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = process.env.npm_package_name || '';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';

export const MJ_SMS_TOKEN: string = process.env.MJ_SMS_TOKEN || '';
IS_PROD && assert(MJ_SMS_TOKEN, 'Missing required `MJ_SMS_TOKEN` env var');
export const MJ_API_KEY_PUBLIC: string = process.env.MJ_API_KEY_PUBLIC || '';
IS_PROD && assert(MJ_API_KEY_PUBLIC, 'Missing required `MJ_API_KEY_PUBLIC` env var');
export const MJ_API_KEY_PRIVATE: string = process.env.MJ_API_KEY_PRIVATE || '';
IS_PROD && assert(MJ_API_KEY_PRIVATE, 'Missing required `MJ_API_KEY_PRIVATE` env var');
