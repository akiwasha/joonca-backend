import {resolve} from 'path';
import {name, version, icon} from './../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';

export const IS_DEV: boolean = NODE_ENV === 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PRODUCTION: boolean = NODE_ENV === 'production';
export const FIXTURES_PATH: string = resolve(`${__dirname}../../../test/fixtures`);
// Others
export const USER_AGENT = `${name}@${version}`;
export const JOONCA_ADMIN_API_KEY: string = process.env.JOONCA_ADMIN_API_KEY || '';
export const JOONCA_STORAGE_ENDPOINT: string =
  process.env.JOONCA_STORAGE_ENDPOINT || 'http://joonca-release-storage.joonca';
