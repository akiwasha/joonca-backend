import path from 'path';
import log, {chalkString} from '@joonca/utils-logger';

export const unlinkAsync = (file: string) => Promise.resolve();
export const renameAsync = (orig: string, dest: string) => Promise.resolve();
export const mkdirpAsync = (dest: string) => Promise.resolve();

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
