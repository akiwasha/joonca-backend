// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
// import {notificationsQueue} from '@joonca/bridge-notifications';
// import createError from 'http-errors';
// import assert from 'assert';
import {Model, OperationMap} from '@mgcrea/mongozest';
import {FilterQuery, CommonOptions, ObjectID} from 'mongodb';
import {unlinkAsync} from 'src/utils/file';
import {STORAGE_ROOT_PATH} from 'src/config/env';
import log, {chalkString} from 'src/utils/logger';

export default function fileLifecycleBehavior<TSchema = {[s: string]: any}>(model: Model<TSchema>) {
  // Cascade deletion to applications
  model.pre('delete', async (filter: FilterQuery<TSchema>, options: CommonOptions, operation: OperationMap) => {
    const docs = await model.find(filter, {projection: {_id: 1, path: 1}});
    await docs.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, doc: TSchema) => {
      const soFar = await promiseSoFar;
      const {_id: fileId, path} = doc;
      const filePath = `${STORAGE_ROOT_PATH}${path}`;
      log.info(`About to unlink file with id=${chalkString(fileId)}`);
      try {
        soFar[fileId] = await unlinkAsync(filePath);
      } catch (err) {
        if (err.code === 'ENOENT') {
          log.warn(`File with path=${chalkString(filePath)} not found at unlink attempt`);
          return;
        }
        throw err;
      }
      log.info(`Successfully unlinked file with id=${chalkString(fileId)}`);
      return soFar;
    }, Promise.resolve({}));
  });
}
