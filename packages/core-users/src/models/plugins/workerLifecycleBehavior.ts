// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
// import {notificationsQueue} from '@joonca/bridge-notifications';
// import createError from 'http-errors';
// import assert from 'assert';
import {Model, OperationMap} from '@mgcrea/mongozest';
import {FilterQuery, CommonOptions, ObjectID} from 'mongodb';
import {has} from 'lodash';

export default function workerLifecycleBehavior<TSchema = {[s: string]: any}>(model: Model<TSchema>) {
  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    const date = new Date();
    // Handle identity legalNumber verification update
    if (update.$set && has(update.$set, 'legalEntity.number')) {
      Object.assign(update.$set, {
        'legalEntity.numberDate': date,
        'legalEntity.verificationStatus': 'pending',
        'legalEntity.verificationError': ''
      });
    }
    // Handle identity identityDocument verification update
    if (update.$set && has(update.$set, 'legalIdentity.document')) {
      Object.assign(update.$set, {
        'legalIdentity.documentDate': date,
        'legalIdentity.verificationStatus': 'pending',
        'legalIdentity.verificationError': ''
      });
    }
  });

  // Cascade deletion to applications
  model.pre('delete', async (filter: FilterQuery<TSchema>, options: CommonOptions, operation: OperationMap) => {
    const docs = await model.find(filter, {projection: {_id: 1}});
    const ids: Array<ObjectID> = docs.map(doc => doc._id);
    await ids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, id: ObjectID) => {
      const soFar = await promiseSoFar;
      const {result} = await model.otherModel('Application').deleteMany({worker: id});
      soFar[id] = result;
      return soFar;
    }, Promise.resolve({}));
  });
}
