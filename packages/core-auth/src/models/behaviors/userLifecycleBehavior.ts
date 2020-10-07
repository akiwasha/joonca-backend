import {CascadeDeleteOperation, User, ObjectId} from '@joonca/typings';
import {Model, WithId} from '@mongozest/core';

export const userLifecycleBehavior = (model: Model<User>): void => {
  // Cascade deletion
  model.pre('delete', async (_op, filter) => {
    const docs = await model.find<WithId<User>>(filter, {projection: {_id: 1}});
    const ids: ObjectId[] = docs.map((doc) => doc._id);
    await ids.reduce<Promise<CascadeDeleteOperation>>(async (promiseSoFar, id) => {
      const soFar = await promiseSoFar;
      const {result} = await model.otherModel('Worker').deleteMany({user: id});
      soFar[id.toHexString()] = result;
      return soFar;
    }, Promise.resolve({}));
  });
};
