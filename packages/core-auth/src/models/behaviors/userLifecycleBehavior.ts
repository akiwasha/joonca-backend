import {User} from '@joonca/typings';
import {Model} from '@mongozest/core';
import {DeleteWriteOpResultObject, ObjectID} from 'mongodb';

export const userLifecycleBehavior = (model: Model<User>): void => {
  // Cascade deletion to workers
  model.pre('delete', async (_op, filter) => {
    const docs = await model.find(filter, {projection: {_id: 1}});
    const ids: Array<ObjectID> = docs.map((doc) => doc._id);
    await ids.reduce(
      async (promiseSoFar: Promise<Record<string, DeleteWriteOpResultObject['result']>>, id: ObjectID) => {
        const soFar = await promiseSoFar;
        const {result} = await model.otherModel('Worker').deleteMany({user: id});
        soFar[id.toHexString()] = result;
        return soFar;
      },
      Promise.resolve({})
    );
  });
};
