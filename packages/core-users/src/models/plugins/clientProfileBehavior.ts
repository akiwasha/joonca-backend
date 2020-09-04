import log, {chalkString, chalkNumber} from 'src/utils/logger';
import {wardenQueue} from '@joonca/service-warden';
import createError from 'http-errors';
import {ObjectId} from 'mongodb';
import assert from 'assert';
import {pick, pickBy} from 'lodash';

import {CLIENT_USER_PROJECTION, CLIENT_PROJECTION, CLIENT_POPULATION} from 'src/config/api';
import {notifySlackAboutCreatedClient} from '@joonca/utils-comms';
import {Model} from '@mongozest/core';
import {BaseSchema} from '@mongozest/core/lib/schema';

const CLIENT_UPDATEABLE_FIELDS = [
  'birthDate',
  'gender',
  'homePlace',
  'nationality',
  'hasAcceptedTerms',
  'hasAcceptedPrivacy'
];

type UserInput = {
  firstName: string;
  lastName: string;
  email: string;
};

export default function clientProfileBehavior<TSchema extends BaseSchema>(model: Model<TSchema>): void {
  const Client = model;

  // Hook to unbind client from user on deletion
  model.pre('deleteOne', async (filter, options, operation) => {
    // @TODO handle both _sid/_id
    const {_sid} = filter;
    if (_sid) {
      const client = await model.findOne({_sid}, {projection: {_id: 1, user: 1}});
      if (client && client.user) {
        await model.otherModel('User').updateOne({_id: client.user}, {$unset: {client: ''}});
      }
    }
  });

  model.addStatics({
    getProfile: async (userId: ObjectId, clientId: ObjectId, query = {}) => {
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is fetching its client profile`);
      const projection = query.projection
        ? pick(CLIENT_PROJECTION, Object.keys(JSON.parse(query.projection)))
        : CLIENT_PROJECTION;
      // Always return _sid
      projection._sid = 1;
      const population = query.population
        ? pick(CLIENT_POPULATION, Object.keys(JSON.parse(query.population)))
        : CLIENT_POPULATION;
      const client = await Client.findOne({_id: clientId}, {projection, population});
      d({client});
      if (!client) {
        throw createError(404);
      }
      // @TODO hybrid projection plugin
      delete client._id;
      if (client.user) {
        delete client.user._id;
      }
      // d({query, projection, population, client});
      return client;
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
        {returnOriginal: false, projection: CLIENT_USER_PROJECTION}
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
      const existingClient = await Client.findOne({user: userId}, {projection: {_id: 1}});
      const operation = existingClient // = user.worker // @NOTE ugly side-effect if 2nd request does fail!
        ? await Client.findOneAndUpdate({user: userId}, {$set: workerInput}, {returnOriginal: false})
        : await Client.insertOne(workerInput);
      const worker = existingClient ? operation.value : operation.ops[0];
      // const {ops: insertOps} = await Client.insertOne(workerInput);
      // const worker = insertOps[0]; // @TODO fix shitty API!
      notifySlackAboutCreatedClient(worker);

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
      const workerInput = pick(profileInput, CLIENT_UPDATEABLE_FIELDS);
      if (!Object.keys(workerInput).length) {
        throw createError(400);
      }

      // Filter projection to given update
      const projection = Object.keys(workerInput).reduce(
        (soFar, key) => {
          const rootKey = key.split('.')[0];
          assert(CLIENT_PROJECTION[rootKey] === 1, `Unexpected projection root key="${rootKey}"`);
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

      const {value: updatedClient} = await Client.findOneAndUpdate(
        {_id: workerId},
        {$set: workerInput},
        {returnOriginal: false, projection}
      );
      delete updatedClient._id;
      // Then let's update the user if required
      const userInput = pick(profileInput, 'avatar', 'firstName', 'lastName', 'email');
      if (Object.keys(userInput).length) {
        // Check legalEntity/legalIdentity status
        const filteredKeys = [];
        const {legalEntity, legalIdentity} = await Client.findOne(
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
          {returnOriginal: false, projection: CLIENT_USER_PROJECTION}
        );
        updatedClient.user = updatedUser;
      }
      // Check for related job triggers
      // @TODO plugin
      if (workerInput.legalStatus === 'done') {
        await wardenQueue.add('checkClientLegalEntity', {workerSid: updatedClient._sid});
      }

      return updatedClient;
    }
  });
}
