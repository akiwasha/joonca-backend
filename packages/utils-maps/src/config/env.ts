import assert from 'assert';
export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = process.env.npm_package_name || '';
export const IS_TEST: boolean = NODE_ENV === 'test';

export const MAPBOX_API_TOKEN: string = process.env.MAPBOX_API_TOKEN || '';
export const GOOGLE_API_KEY: string = process.env.GOOGLE_API_KEY || '';
if (!IS_TEST) {
  assert(MAPBOX_API_TOKEN, 'Missing env var "MAPBOX_API_TOKEN"');
  assert(GOOGLE_API_KEY, 'Missing env var "GOOGLE_API_KEY"');
}
