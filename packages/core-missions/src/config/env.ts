import {resolve} from 'path';
import {name, version} from './../../package.json';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PRODUCTION: boolean = NODE_ENV === 'production';
export const FIXTURES_PATH: string = resolve(`${__dirname}../../../test/fixtures`);
// Others
export const USER_AGENT: string = `${name}@${version}`;
