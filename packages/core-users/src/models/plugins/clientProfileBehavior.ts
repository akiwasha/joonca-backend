import {notificationsQueue} from '@joonca/bridge-notifications';
import {Client, Invitation, Optional, User} from '@joonca/typings';
import {FilterQuery, Model, OptionalId, Populated, Projection, Vacated} from '@mongozest/core';
import assert from 'assert';
import e, {response} from 'express';
import createError from 'http-errors';
import {omit, pick} from 'lodash';
import {ObjectId} from 'mongodb';
import {CLIENT_POPULATION, CLIENT_PROJECTION, CLIENT_USER_PROJECTION} from 'src/config/api';
import {TERMS_OF_USE_LAST_VERSION_DATE} from 'src/config/env';
import log, {chalkString} from 'src/utils/logger';

const CLIENT_UPDATEABLE_FIELDS: (keyof Client)[] = [
  'birthDate',
  'gender',
  'homePlace',
  'nationality',
  'hasAcceptedTerms',
  'hasAcceptedPrivacy'
];

const CLIENT_USER_UPDATEABLE_FIELDS: (keyof User)[] = ['avatar', 'firstName', 'lastName', 'email', 'phoneNumber'];

type UserInput = Required<Pick<User, 'firstName' | 'lastName' | 'email'>>;
export type WorkerInvite = {email: string; name?: string};

export const clientProfileBehavior = (model: Model<Client>): void => {
  const Client = model;
  const clientModel = model.otherModel<Client>('Client');
  const userModel = model.otherModel<User>('User');
  const invitationModel = model.otherModel<Invitation>('Invitation');
  const blockModel = model.otherModel('Block');

  // Hook to unbind client from user on deletion
  model.pre('deleteOne', async (_operation, filter) => {
    // @TODO handle both _sid/_id
    const {_sid} = filter;
    if (_sid) {
      const client = await model.findOne<Vacated<Client>>({_sid}, {projection: {_id: 1, user: 1}});
      if (client && client.user) {
        await clientModel.updateOne({_id: client.user}, {$unset: {client: ''}});
      }
    }
  });

  model.addStatics({
    getProfile: async (userId: ObjectId, clientId: ObjectId, query: FilterQuery<Client> = {}) => {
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
      const client = await Client.findOne<Optional<Populated<Client>, '_id'>>(
        {_id: clientId},
        {projection, population}
      );
      if (!client) {
        throw createError(404);
      }
      // @TODO hybrid projection plugin
      delete client._id;
      if (client.user) {
        delete client.user._id;
      }

      if (!client.hasAcceptedTermsAt || client.hasAcceptedTermsAt < TERMS_OF_USE_LAST_VERSION_DATE) {
        throw createError(403, 'Client must accept last terms of use to use the app.');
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
    updateProfile: async (profileInput: Client, userId: ObjectId, clientId: ObjectId) => {
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its profile`);
      const updatedProfile: Partial<Client> = {};
      // First update the client
      const clientInput = pick(profileInput.client, CLIENT_UPDATEABLE_FIELDS);
      if (Object.keys(clientInput).length) {
        // Filter projection to given update
        const projection = Object.keys(clientInput).reduce<Projection<Client>>(
          (soFar, key) => {
            const rootKey: keyof Client = key.split('.')[0];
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

        const {value: updatedClient} = await clientModel.findOneAndUpdate(
          {_id: clientId},
          {$set: clientInput},
          {returnOriginal: false, projection}
        );
        updatedProfile.client = omit(updatedClient, '_id');
      }

      // Then let's update the user if required
      const userInput = pick(profileInput.user, ...CLIENT_USER_UPDATEABLE_FIELDS);
      if (Object.keys(userInput).length) {
        const {value: updatedUser} = await userModel.findOneAndUpdate(
          {_id: userId},
          {$set: userInput},
          {returnOriginal: false, projection: CLIENT_USER_PROJECTION}
        );
        updatedProfile.user = omit(updatedUser, '_id') as OptionalId<User>;
      }
      // Check for related job triggers
      // @TODO plugin
      // if (clientInput.legalStatus === 'done') {
      //   await wardenQueue.add('checkClientLegalEntity', {workerSid: updatedClient._sid});
      // }

      return updatedProfile;
    },
    inviteWorkers: async (invites: WorkerInvite[], user: User) => {
      log.info(`User with id=${chalkString(user._sid)} is inviting workers to join Joonca`);
      for (const invite of invites) {
        const existingUser = await userModel.findOne({email: invite.email, role: 'worker'});
        try {
          if (existingUser) {
            await invitationModel.clientInvitesExistingUser(user, existingUser);
          } else {
            await invitationModel.clientInvitesProspectUser(user, invite);
          }
        } catch (error) {
          log.error(`Error while inviting worker with email=${chalkString(invite.email)}`, error);
          return {error};
        }
      }
      return {ok: 1};
    },
    canClientLogin: async (userId: ObjectId) => {
      const client = await Client.findOne<Optional<Populated<Client>, '_id'>>(
        {user: userId},
        {projection: {organization: 1}}
      );
      try {
        return !(await blockModel.isUserOrOrganizationTotallyBlocked(userId, client.organization));
      } catch (error) {
        log.error(`Error while checking if user with id=${chalkString(userId.toHexString())} can login`, error);
        return false;
      }
    },
    canClientCreateMissions: async (userId: ObjectId) => {
      const client = await Client.findOne<Optional<Populated<Client>, '_id'>>(
        {user: userId},
        {projection: {organization: 1}}
      );
      try {
        return !(await blockModel.isUserOrOrganizationBlockedFromCreatingMissions(userId, client.organization));
      } catch (error) {
        log.error(
          `Error while checking if user with id=${chalkString(userId.toHexString())} can create missions`,
          error
        );
        return false;
      }
    }
  });
};
