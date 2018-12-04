export const NODE_ENV: string = process.env.NODE_ENV || 'development';

export const IS_PRODUCTION: boolean = NODE_ENV === 'production';
