import {basename, relative} from 'path';
import {kebabCase} from 'lodash';

process.env.NODE_DEBUG_VERBOSE = '1';
require('debug-utils').install();

global.getDbName = fileName => {
  const baseName = basename(fileName, '.ts');
  const packageName = relative(__dirname, fileName)
    .replace('../packages/', '')
    .replace(/\/test\/.*\.ts$/, '');
  return kebabCase(`${packageName}-${baseName}`);
};
