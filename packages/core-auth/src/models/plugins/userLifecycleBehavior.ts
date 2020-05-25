// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
// import {notificationsQueue} from '@joonca/bridge-notifications';
// import createError from 'http-errors';
// import assert from 'assert';
import {Model, OperationMap} from '@mongozest/core';
import {FilterQuery, CommonOptions, ObjectID} from 'mongodb';

export default function userLifecycleBehavior<TSchema>(model: Model<TSchema>) {
  // Cascade deletion to applications
  model.pre('delete', async (filter: FilterQuery<TSchema>, options: CommonOptions, operation: OperationMap) => {
    const docs = await model.find(filter, {projection: {_id: 1}});
    const ids: Array<ObjectID> = docs.map((doc) => doc._id);
    await ids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, id: ObjectID) => {
      const soFar = await promiseSoFar;
      const {result} = await model.otherModel('Worker').deleteMany({user: id});
      soFar[id] = result;
      return soFar;
    }, Promise.resolve({}));
  });
}
