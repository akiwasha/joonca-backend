import {wardenQueue} from '@joonca/service-warden';
import createError from 'http-errors';
import {ObjectId} from 'mongodb';
import assert from 'assert';
import {pick} from 'lodash';

type UserInput = {
  firstName: string;
  lastName: string;
  email: string;
};

export default function workerProfileBehavior(model: Model) {
  const Worker = model;

  // Hook to unbind worker from user on deletion
  model.pre('deleteOne', async (filter, options, operation) => {
    // @TODO handle both _sid/_id
    const {_sid} = filter;
    if (_sid) {
      const worker = await model.findOne({_sid}, {projection: {_id: 1, user: 1}});
      if (worker && worker.user) {
        await model.otherModel('User').updateOne({_id: worker.user}, {$unset: {worker: ''}});
      }
    }
  });

  model.addStatics({
    updateUser: async (updateInput: UserInput, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      const user = await User.findOne({_id: userId}, {projection: {_id: 1}});
      if (!user) {
        throw createError(403);
      }
      const userInput = pick(updateInput, 'avatar', 'firstName', 'lastName', 'email');
      if (Object.keys(userInput).length) {
        await User.updateOne({_id: userId}, {$set: userInput});
      }
      return {_id: userId, ...userInput};
    },
    createProfile: async (profileInput: object, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      const user = await User.findOne({_id: userId}, {projection: {_id: 1, firstName: 1, lastName: 1, worker: 1}});
      if (!user) {
        throw createError(403);
      }
      // if (user.worker) {
      //   throw createError(409, 'Existing worker');
      // }

      // First create/update the worker
      const {gender, nationality, birthDate} = profileInput;
      // const {firstName, lastName} = user;
      // const legalEntity = {name: `${firstName} ${lastName}`};
      const workerInput = {gender, nationality, birthDate, user: userId};
      const existingWorker = await Worker.findOne({user: userId}, {projection: {_id: 1}});
      const operation = existingWorker // = user.worker // @NOTE ugly side-effect if 2nd request does fail!
        ? await Worker.findOneAndUpdate({user: userId}, {$set: workerInput}, {returnOriginal: false})
        : await Worker.insertOne(workerInput);
      const worker = existingWorker ? operation.value : operation.ops[0];
      // const {ops: insertOps} = await Worker.insertOne(workerInput);
      // const worker = insertOps[0]; // @TODO fix shitty API!

      // Then assign worker to user
      if (!user.worker) {
        await User.updateOne({_id: userId}, {$set: {worker: worker._id}});
      }

      return worker;

      /*
      const {avatar, firstName, lastName, email} = profileInput;
      const userInput = {avatar, firstName, lastName, email};
      const {result: updateResult} = await User.updateOne({_id: userId}, {$set: {...userInput, worker: worker._id}});
      // Return populated-like result
      const profile = {...worker, user: userInput};
      return profile;
      */
    },
    updateProfile: async (profileInput: object, userId: ObjectId, workerId: ObjectId) => {
      const User = model.otherModel('User');
      // First update the worker
      const workerInput = pick(
        profileInput,
        'availableSlots',
        'availableRegions',
        'licenses',
        'homePlace',
        'gender',
        'nationality',
        'birthDate',
        'legalStatus',
        'legalEntity.form',
        'legalEntity.number',
        'legalIdentity.document',
        'bankAccount'
      );
      if (!Object.keys(workerInput).length) {
        throw createError(400);
      }
      if (workerInput['legalEntity.number']) {
        workerInput['legalEntity.numberDate'] = new Date();
        workerInput['legalEntity.verificationStatus'] = 'pending';
        workerInput['legalEntity.verificationError'] = '';
      }
      if (workerInput['legalIdentity.document']) {
        workerInput['legalIdentity.documentDate'] = new Date();
        workerInput['legalIdentity.verificationStatus'] = 'pending';
        workerInput['legalIdentity.verificationError'] = '';
      }
      const operation = await Worker.findOneAndUpdate({_id: workerId}, {$set: workerInput}, {returnOriginal: false});
      const worker = operation.value;
      // Then let's update the user if required
      const userInput = pick(profileInput, 'avatar', 'firstName', 'lastName', 'email');
      if (Object.keys(userInput).length) {
        await User.updateOne({_id: userId}, {$set: userInput});
      }
      // Check for related job triggers
      if (workerInput.legalStatus === 'done') {
        await wardenQueue.add('checkWorkerLegalEntity', {workerSid: worker._sid});
      }
      // Return populated-like result
      const profile = {...worker, user: userInput};
      return profile;
    }
  });
}

// const existingWorker = await Worker.findOne({user: userId}, {projection: {_id: 1}});
// const update = await Worker.updateOne({user: userId}, {$set: workerInput, {upsert: true});
// const operation = user.worker
//   ? await Worker.findAndUpdateOne({user: userId}, {$set: workerInput}, {returnOriginal: false})
//   : await Worker.insertOne(workerInput);
// const worker = user.worker ? operation.value : operation.ops[0];
