import * as eta from 'eta';
import {resolve} from 'path';

export const ROOT_PATH = resolve(__dirname, '..');
export const TMP_PATH = resolve(ROOT_PATH, '..', 'tmp');
export const LAYOUTS_PATH = resolve(ROOT_PATH, 'layouts');
export const TEMPLATES_PATH = resolve(ROOT_PATH, 'templates');

console.dir([resolve(TEMPLATES_PATH, 'worker')]);
eta.configure({
  tags: ['{{', '}}'],
  views: [LAYOUTS_PATH, resolve(TEMPLATES_PATH, 'worker')],
  useWith: true
});

const defaults = {
  STATIC_HOST: 'http://static.auth-59376696264b4df492ecac6e0343414c.storage.gra.cloud.ovh.net/static'
};

export {eta, defaults};
