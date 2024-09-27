import {Invitation, User, Worker} from '@joonca/typings';
import {notifySlackAboutCreatedWorker} from '@joonca/utils-comms';
import {FilterQuery, Model, Populated, Projection, WriteableUpdateQuery} from '@mongozest/core';
import assert from 'assert';
import to from 'await-to-ts';
import {HTTPError} from 'got';
import createError from 'http-errors';
import {get, omit, omitBy, pick, pickBy} from 'lodash';
import {ObjectId} from 'mongodb';
import {WORKER_POPULATION, WORKER_PROJECTION, WORKER_USER_PROJECTION} from 'src/config/api';
import {TERMS_OF_USE_LAST_VERSION_DATE} from 'src/config/env';
import log, {chalkString} from 'src/utils/logger';
import {getSiretDetails, matchLegalFormWithCode} from 'src/utils/sirene';
import {wardenQueue} from '@joonca/service-warden';
import {CARREFOUR_VALID_WORKPLACEROLES} from '@joonca/service-warden/src/config/carrefour';

const WORKER_UPDATEABLE_FIELDS = [
  'availableRegions',
  'availableSlots',
  'bankAccount',
  'birthDate',
  'documents',
  'gender',
  'homePlace',
  'legalEntity.form',
  'legalEntity.formCode',
  'legalEntity.number',
  'legalEntity.vatCollector',
  'legalIdentity.document.type',
  'legalIdentity.document.recto',
  'legalIdentity.document.verso',
  'legalStatus',
  'licenses',
  'nationality',
  'hasAcceptedTerms',
  'hasAcceptedTermsAt',
  'hasAcceptedPrivacy',
  'hasAcceptedPrivacyAt',
  'workplaceRoles'
];

const WORKER_PUSH_PULL_FIELDS = ['experiences', 'certificates', 'documents'];
const WORKER_SET_UNSET_FIELDS = [
  /^experiences\.(.+)/,
  /^certificates\.(.+)/,
  /^languages\.(.+)/,
  /^licenses\.(.+)/,
  /^documents\.(.+)/
];

const WORKER_VALID_WORKPLACEROLES = [...CARREFOUR_VALID_WORKPLACEROLES];

type UserInput = Pick<User, 'avatar' | 'firstName' | 'lastName' | 'email'>;

type ProfileInput = Pick<Worker, 'gender' | 'nationality' | 'birthDate'> & UserInput;

export const workerProfileBehavior = (model: Model<Worker>): void => {
  const workerModel = model;
  const userModel = model.otherModel<User>('User');
  const invitationModel = model.otherModel<Invitation>('Invitation');

  // Hook to unbind worker from user on deletion
  model.pre('deleteOne', async (_operation, filter) => {
    // @TODO handle both _sid/_id
    const {_sid} = filter;
    if (_sid) {
      const worker = await model.findOne({_sid}, {projection: {_id: 1, user: 1}});
      if (worker && worker.user) {
        await userModel.updateOne({_id: worker.user}, {$unset: {worker: ''}});
      }
    }
  });

  model.addStatics({
    getProfile: async (userId: ObjectId, workerId: ObjectId, query: FilterQuery<Worker> = {}) => {
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is fetching its profile`);
      const projection = query.projection
        ? pick(WORKER_PROJECTION, Object.keys(JSON.parse(query.projection)))
        : WORKER_PROJECTION;
      // Always return _sid
      projection._sid = 1;
      const population = query.population
        ? pick(WORKER_POPULATION, Object.keys(JSON.parse(query.population)))
        : {user: {isEmailVerified: 1}};
      const worker = await workerModel.findOne({_id: workerId}, {projection, population});
      if (!worker) {
        throw createError(404);
      }
      // @TODO hybrid projection plugin
      delete worker._id;
      if (worker.user) {
        delete worker.user._id;
      }

      if (!worker.hasAcceptedTermsAt || worker.hasAcceptedTermsAt < TERMS_OF_USE_LAST_VERSION_DATE) {
        throw createError(403, 'Worker must accept last terms of use to use the app.');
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
    createProfile: async (profileInput: ProfileInput, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is creating its profile`);

      const user = await User.findOne(
        {_id: userId},
        {projection: {_id: 1, firstName: 1, lastName: 1, worker: 1, email: 1}}
      );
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
      const existingWorker = await workerModel.findOne({user: userId}, {projection: {_id: 1}});

      const operation = existingWorker // = user.worker // @NOTE ugly side-effect if 2nd request does fail!
        ? await workerModel.findOneAndUpdate({user: userId}, {$set: workerInput}, {returnOriginal: false})
        : await workerModel.insertOne(workerInput);
      // @ts-expect-error refactor
      const worker = existingWorker ? operation.value : operation.ops[0];
      notifySlackAboutCreatedWorker(worker);

      // Then assign worker to user
      if (!user.worker) {
        await User.updateOne({_id: userId}, {$set: {worker: worker._id}});
      }
      //if user was invited by client(s), update the invitations objects
      const updatedInvitations = await invitationModel.updateMany(
        {email: user.email},
        {$set: {user: userId, worker: worker._id}}
      );
      if (updatedInvitations.matchedCount > 0) {
        log.info(
          `User with id=${chalkString(userId.toHexString())} was linked to ${
            updatedInvitations.matchedCount
          } invitation(s)`
        );
        // update the whitelisted orgs in the worker object
        const organizations = await invitationModel.find({email: user.email}, {projection: {organization: 1}});
        const organizationsIds = organizations.map((org) => org.organization);
        await workerModel.findOneAndUpdate({_id: worker._id}, {$set: {whitelistedOrganizations: organizationsIds}});
      }

      return worker;
    },
    updateProfile: async (profileInput: Worker, userId: ObjectId, workerId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its profile`);
      const updatedProfile: Partial<Worker> = {};
      // First update the worker
      const workerInput = pick(profileInput, WORKER_UPDATEABLE_FIELDS);
      if (!Object.keys(workerInput).length) {
        throw createError(400);
      }

      // Filter projection to given update
      const projection = Object.keys(workerInput).reduce<Projection<Worker>>(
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

      if (workerInput['legalEntity.formCode']) {
        // match the formCode with the correct legalForm
        workerInput['legalEntity.form'] = matchLegalFormWithCode(workerInput['legalEntity.formCode']);
      }

      const {value: updatedWorker} = await workerModel.findOneAndUpdate(
        {_id: workerId},
        {$set: workerInput},
        {returnOriginal: false, projection}
      );

      //Start a service worker to fetch shareCapital and vatNumber if applicable
      if (workerInput['legalEntity.number'] && workerInput['legalEntity.form'] !== 'Entrepreneur individuel') {
        const workerSid = updatedWorker?._sid;
        await wardenQueue.add('fetchAdditionalCompanyInfo', {workerSid});
      }

      Object.assign(updatedProfile, omit(updatedWorker, '_id'));

      // Then let's update the user if required
      const userInput = pick(profileInput, 'avatar', 'firstName', 'lastName', 'email');
      if (Object.keys(userInput).length) {
        // Check legalEntity/legalIdentity status
        const filteredKeys = [];
        const {legalEntity, legalIdentity} = (await workerModel.findOne(
          {_id: workerId},
          {projection: {legalEntity: 1, legalIdentity: 1}}
        ))!;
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
        updatedProfile.user = updatedUser;
      }
      return updatedProfile;
    },
    updateWorker: async (update: WriteableUpdateQuery<Worker>, userId: ObjectId, workerId: ObjectId) => {
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its worker`);
      // Sanitize update
      const sanitizedUpdate = pick(update, ['$set', '$unset', '$push', '$pull']);
      const remainingUpdate = omitBy(update, (value, key) => key.startsWith('$'));

      if (remainingUpdate.hasAcceptedTerms) {
        remainingUpdate.hasAcceptedTermsAt = new Date();
      }
      if (remainingUpdate.hasAcceptedPrivacy) {
        remainingUpdate.hasAcceptedPrivacyAt = new Date();
      }

      sanitizedUpdate.$set = Object.assign(remainingUpdate, sanitizedUpdate.$set);
      if (!Object.keys(sanitizedUpdate).length) {
        throw createError(400, 'Empty update');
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
        sanitizedUpdate.$set = pickBy(
          sanitizedUpdate.$set,
          (_value, key) =>
            WORKER_SET_UNSET_FIELDS.some((regExp) => regExp.test(key)) || WORKER_UPDATEABLE_FIELDS.includes(key)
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
        throw createError(400, 'Invalid update');
      }

      // Filter projection to given update
      const projection = updatedKeys.reduce<Projection<Worker>>(
        (soFar, key) => {
          const rootKey = key.split('.')[0];
          assert(WORKER_PROJECTION[rootKey] === 1, `Unexpected projection root key="${rootKey}"`);
          soFar[rootKey] = 1;
          return soFar;
        },
        {_sid: 1}
      );

      const {value: updatedWorker} = await workerModel.findOneAndUpdate({_id: workerId}, sanitizedUpdate, {
        returnOriginal: false,
        projection
      });
      delete updatedWorker!._id;
      return updatedWorker;
    },
    // @NOTE A client is blocking a worker
    clientBlock: async (workerSid: string, user: Populated<User>) => {
      assert(workerSid, 'Missing required `workerSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(username)}) is blocking worker=${chalkString(
          workerSid
        )}`
      );
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');
      const {value: updatedWorker} = await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {$addToSet: {blacklistedOrganizations: organizationId}},
        {
          returnOriginal: false,
          projection: {blacklistedOrganizations: 1}
        }
      );
      return {ok: 1, n: 1};
    },
    // @NOTE A client is unblocking a worker
    clientUnblock: async (workerSid: string, user: Populated<User>) => {
      assert(workerSid, 'Missing required `workerSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is unblocking worker=${chalkString(workerSid)}`
      );
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');
      const {value: updatedWorker} = await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {$pull: {blacklistedOrganizations: organizationId}},
        {
          returnOriginal: false,
          projection: {blacklistedOrganizations: 1}
        }
      );
      return {ok: 1, n: 1};
    },
    // @NOTE A client is favoring a worker
    clientFavor: async (workerSid: string, user: Populated<User>) => {
      assert(workerSid, 'Missing required `workerSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(username)}) is favoring worker=${chalkString(
          workerSid
        )}`
      );
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');
      const {value: updatedWorker} = await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {$addToSet: {whitelistedOrganizations: organizationId}},
        {
          returnOriginal: false,
          projection: {whitelistedOrganizations: 1}
        }
      );
      return {ok: 1, n: 1};
    },
    // @NOTE A client is unfavoring a worker
    clientUnfavor: async (workerSid: string, user: Populated<User>) => {
      assert(workerSid, 'Missing required `workerSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is unfavoring worker=${chalkString(workerSid)}`
      );
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');
      const {value: updatedWorker} = await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {$pull: {whitelistedOrganizations: organizationId}},
        {
          returnOriginal: false,
          projection: {whitelistedOrganizations: 1}
        }
      );
      return {ok: 1, n: 1};
    },
    // Get every siret linked to a given siren
    getLegalEntityDetails: async (siren: string) => {
      const [siretErr, siretDetails] = await to(getSiretDetails(siren));
      if (siretErr) {
        if (!(siretErr instanceof HTTPError)) {
          throw siretErr;
        }
        const {response} = siretErr;
        if (![403, 404].includes(response.statusCode)) {
          throw siretErr;
        }
        const errorType = 'INSEE_API_ERROR';
        if ([404].includes(response.statusCode)) {
          throw createError(404, errorType);
        }
        const {body} = response;
        const message = get(body, 'header.message', 'n/a');
        log.warn(`Failed to get siret number with error="${errorType}", message="${message}" with siren="${siren}"`);
        return {ok: 0, n: 1};
      }
      return siretDetails;
    },
    clientAddsWorkplaceRole: async (workerSid: string, user: Populated<User>, body: {workplaceRoleName: string}) => {
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');

      if (!body.workplaceRoleName) {
        throw createError(400);
      }
      if (!WORKER_VALID_WORKPLACEROLES.includes(body.workplaceRoleName)) {
        throw createError(400, `Invalid workplaceRole ${body.workplaceRoleName} specified.`);
      }

      await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {$push: {workplaceRoles: {organization: organizationId, name: body.workplaceRoleName}}},
        {
          returnOriginal: false,
          projection: {workplaceRoles: 1}
        }
      );
      return {ok: 1, n: 1};
    },
    // For now, we only want workers to have only 1 workplaceRole, so each time we update the role, we delete the previous value
    clientUpdatesWorkplaceRole: async (workerSid: string, user: Populated<User>, body: {workplaceRoleName: string}) => {
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');

      if (!body.workplaceRoleName) {
        throw createError(400);
      }
      if (!WORKER_VALID_WORKPLACEROLES.includes(body.workplaceRoleName)) {
        throw createError(400, `Invalid workplaceRole ${body.workplaceRoleName} specified.`);
      }

      await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {
          $unset: {workplaceRoles: 1}
        },
        {
          returnOriginal: false,
          projection: {workplaceRoles: 1}
        }
      );
      await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {
          $push: {workplaceRoles: {organization: organizationId, name: body.workplaceRoleName}}
        },
        {
          returnOriginal: false,
          projection: {workplaceRoles: 1}
        }
      );
      return {ok: 1, n: 1};
    },
    clientDeletesWorkplaceRole: async (workerSid: string, user: Populated<User>, body: {workplaceRoleName: string}) => {
      const {organization: organizationId} = user.client;
      assert(ObjectId.isValid(organizationId), 'Missing required `organizationId`');

      await workerModel.findOneAndUpdate(
        {_sid: workerSid},
        {
          $unset: {workplaceRoles: 1}
        },
        {
          returnOriginal: false,
          projection: {workplaceRoles: 1}
        }
      );
      return {ok: 1, n: 1};
    }
  });
};
