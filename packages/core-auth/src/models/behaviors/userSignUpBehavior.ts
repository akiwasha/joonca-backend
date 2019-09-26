import createError from 'http-errors';
import {IS_TEST, IS_PROD} from 'src/config/env';
import {notificationsQueue} from '@joonca/bridge-notifications';

// @types
import {Model, ObjectId} from '@mgcrea/mongozest';
import log from 'src/utils/logger';

import {isTestMobilePhone} from '../user';

const getRandomInt = (length: number): string =>
  String(Math.floor(Math.random() * Math.floor(Math.pow(10, length) - 1))).padStart(length, '0');

export default function signUpBehavior(model: Model) {
  // @TODO postInitialize
  model.addStatics({
    signUpWorker: async (userInput: object, roleName: string) => {
      const User = model;
      const Group = model.otherModel('Group');
      // const {User, Group} = model.allModels();
      const group = await Group.findOne({name: `${roleName}s`}, {projection: {_id: 1}});
      if (!group) {
        throw createError(404);
      }
      const {_id: groupId} = group;
      const {ops} = await User.insertOne({
        ...userInput,
        role: roleName,
        groups: [groupId],
        isVerified: false
      });
      return ops[0];
    },
    confirmSignUp: async (username: string, verificationCode: string) => {
      const User = model;
      // assert(Object.keys(filter).length > 0);
      log.info(
        `User with username="${username}" is trying to confirm signUp with verificationCode="${verificationCode}"`
      );
      const {value: user} = await User.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, verificationAttemptDate: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PROD) {
        // Rate-limiting throttle
        const elapsedTimeSinceLastVerification = Date.now() - user.verificationAttemptDate * 1;
        if (elapsedTimeSinceLastVerification < 2000) {
          throw createError(429);
        }
        // Rate-limiting max attempts
        if (user.verificationAttempts > 100) {
          throw createError(429);
        }
      }
      if (user.verificationCode !== verificationCode) {
        log.warn(
          `User with username="${username}" failed to confirm signUp with verificationCode="${verificationCode}"`
        );
        throw createError(403, 'Invalid verification code');
      }
      log.info(`User with username="${username}" successfully confirmed signUp`);
      const update = await User.updateOne({username}, {$set: {isVerified: true, verifiedAt: new Date()}});
      // const {result, matchedCount, modifiedCount} = update;
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
    attachDevice: async (userId: ObjectId, deviceId: ObjectId, roleName: string) => {
      const User = model;
      const Device = model.otherModel('Device');
      const {phoneNumber: userPhoneNumber} = await User.findOne({_id: userId}, {projection: {_id: 1, phoneNumber: 1}});
      const isTestPhoneNumber = isTestMobilePhone(userPhoneNumber);
      const verificationCode = isTestPhoneNumber ? userPhoneNumber.slice(-4) : getRandomInt(4);
      const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
      // Transaction
      let result;
      const session = model.startSession();
      session.startTransaction();
      try {
        const {result: userResult} = await User.updateOne(
          {_id: userId},
          {$push: {devices: deviceId}, $set: {...verificationPayload}},
          {session}
        );
        const {result: deviceResult} = await Device.updateOne(
          {_id: deviceId},
          {$set: {updatedBy: userId, ownedBy: userId}},
          {session}
        );
        const foo = await session.commitTransaction();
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
      // if (!IS_TEST) {
      //   log.info(`Sending a new verification SMS to phoneNumber="${userPhoneNumber}"`);
      //   await sendSms({from: 'Joonca', to: userPhoneNumber, text: `Votre code est ${verificationCode}`});
      // }
      return result;
    }
  });
}
