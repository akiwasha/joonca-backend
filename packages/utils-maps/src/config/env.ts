export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = process.env.npm_package_name || '';
export const IS_TEST: boolean = NODE_ENV === 'test';

export const MAPBOX_API_TOKEN: string =
  process.env.MAPBOX_API_TOKEN ||
  'pk.eyJ1IjoibWdjcmVhIiwiYSI6ImNqb2RobWxhMzE3Z2Yza3E5MTRpZzlocngifQ.6dKHQZrgI5fdeWizqSxRcg';
