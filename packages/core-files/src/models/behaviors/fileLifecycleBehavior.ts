import type {CascadeDeleteOperation, File} from '@joonca/typings';
import {Model} from '@mongozest/core';
import {STORAGE_ROOT_PATH} from 'src/config/env';
import {unlinkAsync} from 'src/utils/file';
import log, {chalkString} from 'src/utils/logger';

export const fileLifecycleBehavior = (model: Model<File>): void => {
  // Cascade deletion
  model.pre('delete', async (_op, filter) => {
    const docs = await model.find(filter, {projection: {_id: 1, path: 1}});
    await docs.reduce<Promise<CascadeDeleteOperation<void>>>(async (promiseSoFar, doc) => {
      const soFar = await promiseSoFar;
      const {_id: fileId, path} = doc;
      const filePath = `${STORAGE_ROOT_PATH}${path}`;
      log.info(`About to unlink file with id=${chalkString(fileId)}`);
      try {
        soFar[fileId!.toHexString()] = await unlinkAsync(filePath);
      } catch (err) {
        if (err.code === 'ENOENT') {
          log.warn(`File with path=${chalkString(filePath)} not found at unlink attempt`);
          return soFar;
        }
        throw err;
      }
      log.info(`Successfully unlinked file with id=${chalkString(fileId)}`);
      return soFar;
    }, Promise.resolve({}));
  });
};
