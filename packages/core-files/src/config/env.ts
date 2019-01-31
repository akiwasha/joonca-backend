import path from 'path';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';

export const IS_TEST: boolean = NODE_ENV === 'test';

export const STORAGE_ROOT_PATH: string =
  process.env.STORAGE_ROOT_PATH && !IS_TEST ? path.resolve(process.env.STORAGE_ROOT_PATH) : '/tmp';

export const STORAGE_MAX_FILE_SIZE: number =
  typeof process.env.STORAGE_MAX_FILE_SIZE !== 'undefined'
    ? Number(process.env.STORAGE_MAX_FILE_SIZE)
    : 10 * 1024 * 1024; // 10MB
