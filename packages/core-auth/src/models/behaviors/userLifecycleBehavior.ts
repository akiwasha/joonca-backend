import {CascadeDeleteOperation, User, ObjectId} from '@joonca/typings';
import {Model, WithId} from '@mongozest/core';
import log from 'src/utils/logger';
import createError from 'http-errors';
import {IS_PROD} from 'src/config/env';
import {isTestMobilePhone} from '../user';
import {notificationsQueue} from '@joonca/bridge-notifications';
import getRandomInt from 'src/utils/getRandomInt';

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
      const foundUser = await userModel.findOne({_id: userId}, {projection: {username: 1, phoneNumber: 1}});
      if (!foundUser) {
        throw createError(404);
      }
      const {phoneNumber: userPhoneNumber} = foundUser;
      const isTestPhoneNumber = !IS_PROD || isTestMobilePhone(userPhoneNumber!);
      const verificationCode = isTestPhoneNumber ? userPhoneNumber!.slice(-4) : getRandomInt(4);
      const verificationPayload = {verificationCode, verificationCodeDate: new Date()};
      // Transaction
      let result = {ok: 0, n: 0, nModified: 0};
      const session = model.startSession();
      session.startTransaction();
      try {
        const {result: userResult} = await userModel.updateOne({_id: userId}, {$set: {...verificationPayload}});

        await session.commitTransaction();
        session.endSession();
        result = userResult;
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
      // Mailjet send SMS if it is not a test phoneNumber (093462XXXX)
      if (!isTestPhoneNumber) {
        await notificationsQueue.add(
          'notifyUserAboutVerificationCode',
          {phoneNumber: userPhoneNumber, verificationCode},
          {lifo: true} // or {priority: 1}
        );
      }
      return result;
    },
    confirmDeleteUser: async (userId: string, verificationCode: string) => {
      log.info(
        `User with id="${userId}" is trying to confirm account deletion with verificationCode="${verificationCode}"`
      );
      const existingUser = await userModel.findOne({_id: userId}, {projection: {username: 1, phoneNumber: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      const {verificationAttemptDate = new Date(0)} = existingUser;
      const {value: user} = await userModel.findOneAndUpdate(
        {_id: userId},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - verificationAttemptDate.getTime();
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts! > 100) {
          throw createError(429);
        }
      }
      if (user.verificationCode !== verificationCode) {
        log.warn(
          `User with id="${userId}" failed to confirm his account's deletion with verificationCode="${verificationCode}"`
        );
        throw createError(403, 'Invalid verification code');
      }
      log.info(`User with id="${userId}" successfully confirmed his account's deletion`);
      // Rather than deleting the user, we add a prefix to his username & phone number so he can't log in anymore
      const update = await userModel.updateOne(
        {_id: userId},
        {$set: {username: `9999${existingUser.username}`, phoneNumber: `9999${existingUser.phoneNumber}`}}
      );
      log.debug(`Update result = ${update.result}`);
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    }
  });
};
