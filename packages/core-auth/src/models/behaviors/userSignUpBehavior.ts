import createError from 'http-errors';
import {ObjectId, Int} from 'mongodb';
import {randomBytes} from 'crypto';
import {promisify, isString} from 'util';
import {IS_PRODUCTION} from './../../config/env';
// @types
import {Model} from '@mgcrea/mongozest';
// import {Long, Decimal128 as Decimal} from 'mongodb';

// const randomBytesAsync = promisify(randomBytes);
// d((await randomBytesAsync(2)).readInt16LE());

const getRandomInt = (length: number): string =>
  String(Math.floor(Math.random() * Math.floor(Math.pow(10, length) - 1))).padStart(length, '0');

export default function signUpBehavior(model: Model) {
  // @TODO postInitialize
  model.addStatics({
    signUp: async (userInput: object, roleName: string) => {
      const User = model;
      const Group = model.otherModel('Group');
      // const {User, Group} = model.allModels();
      const group = await Group.findOne({name: `${roleName}s`}, {projection: {_id: 1}});
      if (!group) {
        throw createError(404);
      }
      const {_id: groupId} = group;
      const response = await User.insertOne({
        ...userInput,
        role: roleName,
        groups: [groupId],
        verificationCode: '0000',
        verificationCodeDate: new Date()
      });
      const {insertedCount, insertedId} = response;
      const document = await User.findOne(insertedId, {projection: {_id: 1, username: 1}});
      return document;
    },
    confirmSignUp: async (username: string, verificationCode: string) => {
      const User = model;
      // const user = await User.findOne({_id}, {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1}});
      const {value: user} = await User.findOneAndUpdate(
        {username},
        {$inc: {verificationAttempts: 1}, $set: {verificationAttemptDate: new Date()}},
        {projection: {_id: 1, verificationCode: 1, verificationAttempts: 1, verificationAttemptDate: 1, createdAt: 1}}
      );
      if (!user) {
        throw createError(404);
      }
      if (IS_PRODUCTION) {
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
        throw createError(403);
      }
      const update = await User.updateOne({username}, {$set: {isVerified: true, verifiedAt: new Date()}});
      // const {result, matchedCount, modifiedCount} = update;
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    }
  });
}
