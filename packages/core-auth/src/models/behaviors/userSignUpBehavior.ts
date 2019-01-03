import createError from 'http-errors';
import got from 'got';
import {IS_TEST, IS_PROD, MJ_SMS_TOKEN} from '../../config/env';

// @types
import {Model, ObjectId} from '@mgcrea/mongozest';
import log from '@joonca/utils-logger';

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
      const verificationCode = getRandomInt(4);
      const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
      const {ops} = await User.insertOne({
        ...userInput,
        role: roleName,
        groups: [groupId],
        ...verificationPayload
      });
      // Mailjet send SMS
      if (!IS_TEST) {
        const {username: userPhoneNumber} = userInput;
        log.info(`Sending a new verification SMS to phoneNumber="${userPhoneNumber}"`);
        await got.post('https://api.mailjet.com/v4/sms-send', {
          json: true,
          headers: {Authorization: `Bearer ${MJ_SMS_TOKEN}`},
          body: {From: 'Joonca', To: userPhoneNumber, Text: `Votre code est ${verificationCode}`}
        });
      }
      // const {insertedCount, insertedId, ops} = response;
      // const document = await User.findOne(insertedId, {projection: {_id: 1, username: 1}});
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
      const {phoneNumber: userPhoneNumber} = await User.findOne({_id: userId}, {projection: {_id: 1, phoneNumber: 1}});
      const verificationCode = getRandomInt(4);
      const verificationPayload = {isVerified: false, verificationCode, verificationCodeDate: new Date()};
      const {result} = await User.updateOne(
        {_id: userId},
        {$push: {devices: deviceId}, $set: {...verificationPayload}}
      );
      // Mailjet send SMS
      log.info(`Sending a new verification SMS to phoneNumber="${userPhoneNumber}"`);
      await got.post('https://api.mailjet.com/v4/sms-send', {
        json: true,
        headers: {Authorization: `Bearer ${MJ_SMS_TOKEN}`},
        body: {From: 'Joonca', To: userPhoneNumber, Text: `Votre code est ${verificationCode}`}
      });
      // const {insertedCount, insertedId, ops} = response;
      // const document = await User.findOne(insertedId, {projection: {_id: 1, username: 1}});
      return result;
    }
  });
}
