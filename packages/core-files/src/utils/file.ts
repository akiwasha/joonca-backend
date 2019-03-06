import path from 'path';
import mkdirp from 'mkdirp';
// import mime from 'mime/lite';
// import createError from 'http-errors';
import {promisify} from 'util';
import log, {chalkString} from '@joonca/utils-logger';

import {unlink, rename} from 'fs';

export const unlinkAsync = promisify(unlink);
export const renameAsync = promisify(rename);
export const mkdirpAsync = promisify(mkdirp);

export const safelyMove = async (orig: string, dest: string) => {
  const destDirname = path.dirname(dest);
  try {
    await mkdirpAsync(destDirname);
  } catch (err) {
  } finally {
    log.debug(`fs.renameAsync(${chalkString(orig)}, ${chalkString(dest)})`);
    await renameAsync(orig, dest);
  }
};
