import {resolve} from 'path';
import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';

export const FIXTURES_PATH: string = resolve(`${__dirname}../../../test/fixtures`);
// To track if the user accepted the last version of terms of use
export const TERMS_OF_USE_LAST_VERSION_DATE = new Date(2023, 0, 17, 1); //17/01/2023
// Others
export const USER_AGENT: string = `${name}@${version}`;
