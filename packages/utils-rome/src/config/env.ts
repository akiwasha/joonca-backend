export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = process.env.npm_package_name || '';
export const IS_TEST: boolean = NODE_ENV === 'test';
