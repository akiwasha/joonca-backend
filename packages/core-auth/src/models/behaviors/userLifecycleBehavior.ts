import {CascadeDeleteOperation, User, ObjectId} from '@joonca/typings';
import {Model, WithId} from '@mongozest/core';
import log from 'src/utils/logger';
import createError from 'http-errors';

export const userLifecycleBehavior = (model: Model<User>): void => {
  const userModel = model;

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

  model.addStatics({
    deleteUser: async (userId: string) => {
      log.info(`User with _id="${userId}" is asking to delete his account.`);
      const existingUser = await userModel.findOne({_id: userId}, {projection: {username: 1, phoneNumber: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      // Rather than deleting the user, we add a prefix to his username & phone number so he can't log in anymore
      const update = await userModel.updateOne(
        {_id: userId},
        {$set: {username: `9999${existingUser.username}`, phoneNumber: `9999${existingUser.phoneNumber}`}}
      );
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    }
  });
};
