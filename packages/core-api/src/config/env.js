export const NODE_DEBUG = process.env.NODE_DEBUG
  ? process.env.NODE_DEBUG !== 'disabled'
  : process.env.NODE_ENV === 'development';

export const {NODE_HOST = '0.0.0.0', NODE_PORT = 3000, NODE_ENV = 'development'} = process.env;
