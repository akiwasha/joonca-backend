export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_DEV: boolean = NODE_ENV === 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';

export const USE_FILE_LOGS = IS_DEV;
export const FILE_LOGS_PATH = `${process.cwd()}/tmp`;
