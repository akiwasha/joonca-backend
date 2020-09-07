import log, {chalkString, chalkNumber} from 'src/utils/logger';
import {wardenQueue} from '@joonca/service-warden';
import createError from 'http-errors';
import {ObjectId} from 'mongodb';
import assert from 'assert';
import {pick, pickBy, omit, update} from 'lodash';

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

const CLIENT_USER_UPDATEABLE_FIELDS = ['avatar', 'firstName', 'lastName', 'email'];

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
      const userInput = pick(updateInput, ...CLIENT_USER_UPDATEABLE_FIELDS);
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
    updateProfile: async (profileInput: object, userId: ObjectId, clientId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its profile`);
      const updatedProfile = {};
      // First update the client
      const clientInput = pick(profileInput.client, CLIENT_UPDATEABLE_FIELDS);
      if (Object.keys(clientInput).length) {
        // Filter projection to given update
        const projection = Object.keys(clientInput).reduce(
          (soFar, key) => {
            const rootKey = key.split('.')[0];
            assert(CLIENT_PROJECTION[rootKey] === 1, `Unexpected projection root key="${rootKey}"`);
            soFar[rootKey] = 1;
            return soFar;
          },
          {_sid: 1}
        );

        if (clientInput.hasAcceptedTerms) {
          clientInput.hasAcceptedTermsAt = new Date();
        }
        if (clientInput.hasAcceptedPrivacy) {
          clientInput.hasAcceptedPrivacyAt = new Date();
        }

        const {value: updatedClient} = await Client.findOneAndUpdate(
          {_id: clientId},
          {$set: clientInput},
          {returnOriginal: false, projection}
        );
        updatedProfile.client = omit(updatedClient, '_id');
      }

      // Then let's update the user if required
      const userInput = pick(profileInput.user, ...CLIENT_USER_UPDATEABLE_FIELDS);
      if (Object.keys(userInput).length) {
        const {value: updatedUser} = await User.findOneAndUpdate(
          {_id: userId},
          {$set: userInput},
          {returnOriginal: false, projection: CLIENT_USER_PROJECTION}
        );
        updatedProfile.user = omit(updatedUser, '_id');
      }
      // Check for related job triggers
      // @TODO plugin
      // if (clientInput.legalStatus === 'done') {
      //   await wardenQueue.add('checkClientLegalEntity', {workerSid: updatedClient._sid});
      // }

      return updatedProfile;
    }
  });
}
