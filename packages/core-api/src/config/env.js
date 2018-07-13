export const NODE_DEBUG = process.env.NODE_DEBUG
  ? process.env.NODE_DEBUG !== 'disabled'
  : process.env.NODE_ENV === 'development';
export const NODE_HOST = process.env.NODE_HOST || '0.0.0.0';
export const NODE_PORT = process.env.NODE_PORT || 3000;
export const NODE_ENV = process.env.NODE_ENV || 'development';
