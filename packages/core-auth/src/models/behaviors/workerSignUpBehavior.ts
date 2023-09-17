import {notificationsQueue} from '@joonca/bridge-notifications';
import type {Device, Group, User, UserRole, Worker} from '@joonca/typings';
import {Model, ObjectId} from '@mongozest/core';
import to from 'await-to-js';
import createError from 'http-errors';
import {IS_DEV, IS_PROD} from 'src/config/env';
import getRandomInt from 'src/utils/getRandomInt';
import log from 'src/utils/logger';
import {isTestMobilePhone} from '../user';

export const workerSignUpBehavior = (model: Model<User>): void => {
  const userModel = model;
  const groupModel = model.otherModel<Group>('Group');
  const deviceModel = model.otherModel<Device>('Device');
  model.addStatics({
    signUpWorker: async (userInput: User, roleName: UserRole) => {
      // const {User, Group} = model.allModels();
      const group = await groupModel.findOne({name: `${roleName}s`}, {projection: {_id: 1}});
      if (!group) {
        throw createError(404);
      }
      const {_id: groupId} = group;
      const {ops} = await userModel.insertOne({
        ...userInput,
        role: roleName,
        groups: [groupId!],
        isVerified: false
      });
      return ops[0];
    },
    confirmSignUpWorker: async (username: string, verificationCode: string) => {
      log.info(
        `User with username="${username}" is trying to confirm signUp with verificationCode="${verificationCode}"`
      );
      const existingUser = await userModel.findOne({username}, {projection: {verificationAttemptDate: 1}});
      if (!existingUser) {
        throw createError(404);
      }
      const {verificationAttemptDate = new Date(0)} = existingUser;
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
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
          throw createError(429, 'Too many verification attempts');
        }
      }
      if (user.verificationCode !== verificationCode) {
        log.warn(
          `User with username="${username}" failed to confirm signUp with verificationCode="${verificationCode}"`
        );
        throw createError(403, 'Invalid verification code');
      }
      log.info(`User with username="${username}" successfully confirmed signUp`);
      const update = await userModel.updateOne({username}, {$set: {isVerified: true, verifiedAt: new Date()}});
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
    attachDevice: async (userId: ObjectId, deviceId: ObjectId) => {
      const [err, foundUser] = await to(userModel.findOne({_id: userId}, {projection: {_id: 1, phoneNumber: 1}}));
      if (err) {
        throw err;
      }
      const {phoneNumber: userPhoneNumber} = foundUser!;
      const isTestPhoneNumber = !IS_PROD || isTestMobilePhone(userPhoneNumber!);
      const verificationCode = isTestPhoneNumber ? userPhoneNumber!.slice(-4) : getRandomInt(4);
      const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
      // Transaction
      let result;
      const session = model.startSession();
      session.startTransaction();
      try {
        const {result: userResult} = await userModel.updateOne(
          {_id: userId},
          {$push: {devices: deviceId}, $set: {...verificationPayload}},
          {session}
        );
        const {result: deviceResult} = await deviceModel.updateOne(
          {_id: deviceId},
          {$set: {updatedBy: userId, ownedBy: userId}},
          {session}
        );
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
    resendVerificationCode: async (username: string) => {
      const [err, foundUser] = await to(userModel.findOne({username}, {projection: {_id: 1, phoneNumber: 1}}));
      if (err) {
        throw err;
      }
      const {phoneNumber: userPhoneNumber} = foundUser!;
      const isTestPhoneNumber = !IS_PROD || isTestMobilePhone(userPhoneNumber!);
      const verificationCode = isTestPhoneNumber ? userPhoneNumber!.slice(-4) : getRandomInt(4);
      const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
      const {value: user} = await userModel.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {...verificationPayload}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, createdAt: 1}}
      );
      // Mailjet send SMS if it is not a test phoneNumber (093462XXXX)
      if (!isTestPhoneNumber) {
        // Rate-limiting max attempts
        if (user?.verificationAttempts && user.verificationAttempts > 100) {
          throw createError(429, 'Too many verification attempts');
        }
        await notificationsQueue.add(
          'notifyUserAboutVerificationCode',
          {phoneNumber: userPhoneNumber, verificationCode},
          {lifo: true} // or {priority: 1}
        );
      }
      return user;
    }
  });
};
