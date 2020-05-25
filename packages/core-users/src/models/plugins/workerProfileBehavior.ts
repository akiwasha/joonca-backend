import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import {wardenQueue} from '@joonca/service-warden';
import createError from 'http-errors';
import {ObjectId} from 'mongodb';
import assert from 'assert';
import {pick, pickBy} from 'lodash';

import {WORKER_USER_PROJECTION, WORKER_PROJECTION, WORKER_POPULATION} from 'src/config/api';
import {notifySlackAboutCreatedWorker} from '@joonca/utils-comms';

const WORKER_UPDATEABLE_FIELDS = [
  'availableRegions',
  'availableSlots',
  'bankAccount',
  'birthDate',
  'gender',
  'homePlace',
  'legalEntity.form',
  'legalEntity.number',
  'legalIdentity.document',
  'legalStatus',
  'licenses',
  'nationality',
  'hasAcceptedTerms',
  'hasAcceptedPrivacy'
];

const WORKER_PUSH_PULL_FIELDS = ['experiences', 'certificates'];
const WORKER_SET_UNSET_FIELDS = [/^experiences\.(.+)/, /^certificates\.(.+)/, /^languages\.(.+)/, /^licenses\.(.+)/];

type UserInput = {
  firstName: string;
  lastName: string;
  email: string;
};

export default function workerProfileBehavior<Tchema>(model: Model) {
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
    getProfile: async (userId: ObjectId, workerId: ObjectId, query = {}) => {
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is fetching its profile`);
      const projection = query.projection
        ? pick(WORKER_PROJECTION, Object.keys(JSON.parse(query.projection)))
        : WORKER_PROJECTION;
      // Always return _sid
      projection._sid = 1;
      const population = query.population ? pick(WORKER_POPULATION, Object.keys(JSON.parse(query.population))) : {};
      const worker = await Worker.findOne({_id: workerId}, {projection, population});
      if (!worker) {
        throw createError(404);
      }
      // @TODO hybrid projection plugin
      delete worker._id;
      if (worker.user) {
        delete worker.user._id;
      }
      // d({query, projection, population, worker});
      return worker;
    },
    updateUser: async (updateInput: UserInput, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating itself`);
      const userInput = pick(updateInput, 'avatar', 'firstName', 'lastName', 'email');
      if (!Object.keys(userInput).length) {
        throw createError(400);
      }
      const {value: updatedUser} = await User.findOneAndUpdate(
        {_id: userId},
        {$set: userInput},
        {returnOriginal: false, projection: WORKER_USER_PROJECTION}
      );
      return updatedUser;
    },
    createProfile: async (profileInput: object, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is creating its profile`);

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
      notifySlackAboutCreatedWorker(worker);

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
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its profile`);
      // First update the worker
      const workerInput = pick(profileInput, WORKER_UPDATEABLE_FIELDS);
      if (!Object.keys(workerInput).length) {
        throw createError(400);
      }

      // Filter projection to given update
      const projection = Object.keys(workerInput).reduce(
        (soFar, key) => {
          const rootKey = key.split('.')[0];
          assert(WORKER_PROJECTION[rootKey] === 1, `Unexpected projection root key="${rootKey}"`);
          soFar[rootKey] = 1;
          return soFar;
        },
        {_sid: 1}
      );

      if (workerInput.hasAcceptedTerms) {
        workerInput.hasAcceptedTermsAt = new Date();
      }
      if (workerInput.hasAcceptedPrivacy) {
        workerInput.hasAcceptedPrivacyAt = new Date();
      }

      const {value: updatedWorker} = await Worker.findOneAndUpdate(
        {_id: workerId},
        {$set: workerInput},
        {returnOriginal: false, projection}
      );
      delete updatedWorker._id;
      // Then let's update the user if required
      const userInput = pick(profileInput, 'avatar', 'firstName', 'lastName', 'email');
      if (Object.keys(userInput).length) {
        // Check legalEntity/legalIdentity status
        const filteredKeys = [];
        const {legalEntity, legalIdentity} = await Worker.findOne(
          {_id: workerId},
          {projection: {legalEntity: 1, legalIdentity: 1}}
        );
        const hasVerifiedLegalEntity = legalEntity && legalEntity.isVerified === true;
        if (hasVerifiedLegalEntity) {
          filteredKeys.push('firstName', 'lastName');
        }
        const hasVerifiedLegalIdentity = legalIdentity && legalIdentity.isVerified === true;
        if (hasVerifiedLegalIdentity) {
          filteredKeys.push('gender', 'nationality');
        }
        const {value: updatedUser} = await User.findOneAndUpdate(
          {_id: userId},
          {$set: userInput},
          {returnOriginal: false, projection: WORKER_USER_PROJECTION}
        );
        updatedWorker.user = updatedUser;
      }
      // Check for related job triggers
      // @TODO plugin
      if (workerInput.legalStatus === 'done') {
        await wardenQueue.add('checkWorkerLegalEntity', {workerSid: updatedWorker._sid});
      }

      return updatedWorker;
    },
    updateWorker: async (update: UpdateQuery<TSchema>, userId: ObjectId, workerId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its worker`);
      // Sanitize update
      const sanitizedUpdate = pick(update, ['$set', '$unset', '$push', '$pull']);
      if (!Object.keys(update).length) {
        throw createError(400);
      }
      const updatedKeys = [];
      if (sanitizedUpdate.$push) {
        sanitizedUpdate.$push = pick(sanitizedUpdate.$push, WORKER_PUSH_PULL_FIELDS);
        updatedKeys.push(...Object.keys(sanitizedUpdate.$push));
      }
      if (sanitizedUpdate.$pull) {
        sanitizedUpdate.$pull = pick(sanitizedUpdate.$pull, WORKER_PUSH_PULL_FIELDS);
        updatedKeys.push(...Object.keys(sanitizedUpdate.$pull));
      }
      if (sanitizedUpdate.$set) {
        sanitizedUpdate.$set = pickBy(sanitizedUpdate.$set, (_value, key) =>
          WORKER_SET_UNSET_FIELDS.some((regExp) => regExp.test(key))
        );
        updatedKeys.push(...Object.keys(sanitizedUpdate.$set));
      }
      if (sanitizedUpdate.$unset) {
        sanitizedUpdate.$unset = pickBy(sanitizedUpdate.$unset, (_value, key) =>
          WORKER_SET_UNSET_FIELDS.some((regExp) => regExp.test(key))
        );
        updatedKeys.push(...Object.keys(sanitizedUpdate.$unset));
      }
      if (!updatedKeys.length) {
        throw createError(400);
      }

      // Filter projection to given update
      const projection = updatedKeys.reduce(
        (soFar, key) => {
          const rootKey = key.split('.')[0];
          assert(WORKER_PROJECTION[rootKey] === 1, `Unexpected projection root key="${rootKey}"`);
          soFar[rootKey] = 1;
          return soFar;
        },
        {_sid: 1}
      );

      const {value: updatedWorker} = await Worker.findOneAndUpdate({_id: workerId}, sanitizedUpdate, {
        returnOriginal: false,
        projection
      });
      delete updatedWorker._id;
      // d({updatedWorker});
      return updatedWorker;
    }
  });
}

// const existingWorker = await Worker.findOne({user: userId}, {projection: {_id: 1}});
// const update = await Worker.updateOne({user: userId}, {$set: workerInput, {upsert: true});
// const operation = user.worker
//   ? await Worker.findAndUpdateOne({user: userId}, {$set: workerInput}, {returnOriginal: false})
//   : await Worker.insertOne(workerInput);
// const worker = user.worker ? operation.value : operation.ops[0];
