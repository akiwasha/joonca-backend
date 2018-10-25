require('debug-utils').install();
import {basename, relative} from 'path';
import {kebabCase} from 'lodash';

global.getDbName = fileName => {
  const baseName = basename(fileName, '.ts');
  const packageName = relative(__dirname, fileName)
    .replace('../packages/', '')
    .replace(/\/test\/.*\.ts$/, '');
  return kebabCase(`${packageName}-${baseName}`);
};
