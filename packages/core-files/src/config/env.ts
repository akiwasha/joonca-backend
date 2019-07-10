import {resolve} from 'path';
import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';

export const STORAGE_ROOT_PATH: string =
  process.env.STORAGE_ROOT_PATH && !IS_TEST ? resolve(process.env.STORAGE_ROOT_PATH) : '/tmp';

export const STORAGE_MAX_FILE_SIZE: number = 12 * 1024 * 1024;
// export const STORAGE_MAX_FILE_SIZE: number =
//   typeof process.env.STORAGE_MAX_FILE_SIZE !== 'undefined'
//     ? Number(process.env.STORAGE_MAX_FILE_SIZE)
//     : 10 * 1024 * 1024; // 10MB
