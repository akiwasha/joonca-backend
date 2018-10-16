import createError from 'http-errors';
import {ObjectId, Int} from 'mongodb';
import {randomBytes} from 'crypto';
import {promisify, isString} from 'util';
// import {Long, Decimal128 as Decimal} from 'mongodb';

// const randomBytesAsync = promisify(randomBytes);
// d((await randomBytesAsync(2)).readInt16LE());

const getRandomInt = (length: number): string =>
  String(Math.floor(Math.random() * Math.floor(Math.pow(10, length) - 1))).padStart(length, '0');

export default function signUpBehavior(model, options) {
  // @TODO postInitialize
  model.addStatics({
    signUp: async (userInput: object, roleName: string) => {
      const User = model;
      const Group = model.otherModel('Group');
      // const {User, Group} = model.allModels();
      const {_id: groupId} = await Group.findOne({name: `${roleName}s`}, {projection: {_id: 1}});
      const response = await User.insertOne({...userInput, role: roleName, groups: [groupId]});
      const {insertedCount, insertedId} = response;
      const document = await User.findOne(insertedId, {projection: {_id: 1, username: 1}});
      return document;
    },
    confirmSignUp: async (_id: ObjectId, validationCode: number) => {
      const User = model;
      const user = await User.findOne({_id}, '_id validationCode validationAttempts');
      if (!user) {
        throw new createError(404);
      }
      if (user.validationCode !== validationCode) {
        throw new createError(403);
      }
      const update = await User.updateOne({_id}, {$set: {isValidated: true, validatedAt: new Date()}});
      // const {result, matchedCount, modifiedCount} = update;
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    }
  });
}
