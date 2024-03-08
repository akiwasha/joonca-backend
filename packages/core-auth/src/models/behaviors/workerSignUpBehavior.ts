import {notificationsQueue} from '@joonca/bridge-notifications';
import type {Device, Group, User, UserRole, Worker} from '@joonca/typings';
import jwt from 'jsonwebtoken';
import {Model, ObjectId} from '@mongozest/core';
import to from 'await-to-js';
import createError from 'http-errors';
import {IS_PROD, JOONCA_JWT_SECRET} from 'src/config/env';
import getRandomInt from 'src/utils/getRandomInt';
import log from 'src/utils/logger';
import {isTestMobilePhone} from '../user';

type UserSignUpInput = {
  user: Pick<User, 'firstName' | 'lastName' | 'email' | 'username' | 'phoneNumber'>;
  worker: Pick<Worker, 'gender' | 'nationality' | 'birthDate'>;
  hasAcceptedTerms: boolean;
};

export const workerSignUpBehavior = (model: Model<User>): void => {
  const userModel = model;
  const groupModel = model.otherModel<Group>('Group');
  const deviceModel = model.otherModel<Device>('Device');
  const workerModel = model.otherModel<Worker>('Worker');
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
    signUpWorkerFromWebsite: async (userInput: UserSignUpInput, roleName: UserRole) => {
      const group = await groupModel.findOne({name: `${roleName}s`}, {projection: {_id: 1}});
      if (!group) {
        throw createError(404);
      }
      // Transaction
      let result;
      const session = model.startSession();
      session.startTransaction();
      try {
        const {_id: groupId} = group;
        const {
          result: userResult,
          insertedId: insertedUserId,
          ops
        } = await userModel.insertOne(
          {
            ...userInput.user,
            role: roleName,
            groups: [groupId!],
            isVerified: false
          },
          {session}
        );
        const {result: workerResult, insertedId: insertedWorkerId} = await workerModel.insertOne(
          {
            ...userInput.worker,
            user: insertedUserId,
            hasAcceptedTerms: true,
            hasAcceptedPrivacy: true,
            hasAcceptedTermsAt: new Date(),
            hasAcceptedPrivacyAt: new Date()
          },
          {session}
        );
        const {result: userUpdateResult} = await userModel.updateById(
          insertedUserId,
          {
            $set: {worker: insertedWorkerId}
          },
          {session}
        );

        await session.commitTransaction();
        session.endSession();
        result = userUpdateResult;
        // send email verification
        const newUser = ops[0];
        log.info(`User with username="${newUser.username}" is trying to send email verification`);
        const token = jwt.sign({userId: newUser._id}, JOONCA_JWT_SECRET, {expiresIn: '1d'});
        await notificationsQueue.add(
          'notifyWorkerUserAboutEmailVerificationLink',
          {email: newUser.email, token, userSid: newUser._sid},
          {lifo: true} // or {priority: 1}
        );
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }

      return result;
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
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, createdAt: 1, worker: 1}}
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
    },
    sendEmailVerificationWorkerUser: async (userId: ObjectId) => {
      const user = await userModel.findById(userId, {
        projection: {email: 1, isEmailVerified: 1, username: 1, _sid: 1}
      });
      log.info(`${JSON.stringify(user)}`);
      if (!user) {
        throw createError(404);
      }
      if (user.isEmailVerified) {
        throw createError(400, 'Email already verified');
      }
      log.info(`User with username="${user.username}" is trying to send email verification`);
      const token = jwt.sign({userId: user._id}, JOONCA_JWT_SECRET, {expiresIn: '1d'});
      await notificationsQueue.add(
        'notifyWorkerUserAboutEmailVerificationLink',
        {email: user.email, token, userSid: user._sid},
        {lifo: true} // or {priority: 1}
      );
      return token;
    },
    verifyEmailWorkerUser: async (token: string) => {
      const decoded = jwt.verify(token, JOONCA_JWT_SECRET);
      const user = await userModel.findById((decoded as jwt.JwtPayload).userId, {
        projection: {isEmailVerified: 1, username: 1}
      });
      if (!user) {
        throw createError(400, 'Invalid token');
      }
      if (user.isEmailVerified) {
        throw createError(400, 'Email already verified');
      }
      log.info(`User with username="${user.username}" is trying to verify email with token="${token}"`);
      const update = await userModel.updateById((decoded as jwt.JwtPayload).userId, {
        $inc: {verificationAttempts: 1},
        $set: {isEmailVerified: true, emailVerifiedAt: new Date()}
      });
      const {ok, n, nModified} = update.result;
      if (ok && nModified) {
        log.info(`User with username="${user.username}" successfully verified email`);
      }
      return {ok, n, nModified};
    }
  });
};
