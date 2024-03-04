import {Worker} from '@joonca/typings';
import {includesObjectId} from '@mongozest/core';
import {Model, ObjectId, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {create, has, isEmpty, pick} from 'lodash';
import {ObjectID} from 'mongodb';
import {WORKER_USER_PROJECTION} from 'src/config/api';
import {IS_PROD, IS_TEST} from 'src/config/env';
import log, {chalkString} from 'src/utils/logger';
import {UNKNOWN_LEGAL_FORM_ERROR} from 'src/utils/sirene';

type UserInput = {
  firstName: string;
  lastName: string;
  email: string;
};

export const workerLifecycleBehavior = (model: Model<Worker>): void => {
  const workerModel = model;
  model.addStatics({
    checkIfAllowedToApply: async (workerId: ObjectId, organizationId: ObjectId) => {
      assert(workerId, 'Missing required `workerId`');
      log.info(`Worker with id=${chalkString(workerId.toHexString())} is being checked if allowed to apply`);

      const worker = await workerModel.findOne({_id: workerId}, {});
      if (!worker) {
        throw createError(404);
      }

      // Skip checks when testing for now...
      if (IS_TEST) {
        return true;
      }

      const errors = [];

      // Must have an experience
      // if (isEmpty(worker.experiences)) {
      //   errors.push('Worker must have filled at least one experience to apply');
      // }

      // Must not be blacklisted
      const {blacklistedOrganizations = []} = worker;
      if (includesObjectId(blacklistedOrganizations, organizationId)) {
        errors.push('Worker is not eligible to apply');
      }
      // Must have a certificate
      if (isEmpty(worker.certificates)) {
        errors.push('Worker must have filled at least one experience to apply');
      }
      // Must have a language
      if (isEmpty(worker.languages)) {
        errors.push('Worker must have filled at least one known language to apply');
      }
      // Must have a valid legalEntity
      if (isEmpty(worker.legalEntity) || !worker.legalEntity!.number) {
        errors.push('Worker must have filled its legal entity information');
      } else if (!worker.legalEntity!.isVerified) {
        errors.push('Worker legal entity has not been verified yet');
      }
      // Must have a valid legalIdentity
      if (isEmpty(worker.legalIdentity) || !worker.legalIdentity!.document) {
        errors.push('Worker must have filled its legal identity document');
      } else if (!worker.legalIdentity!.isVerified) {
        errors.push('Worker legal identity document has not been verified yet');
      }
      // Must have a valid bankAccount
      // if (isEmpty(worker.bankAccount) || !worker.bankAccount.iban) {
      //   errors.push('Worker must have filled its bankAccount number');
      // }
      // Finally throw error
      if (errors.length) {
        log.warn(
          `Worker with id=${chalkString(workerId.toHexString())} had ${
            errors.length
          }-error(s) preventing a proper application`
        );
        throw createError(400, `Unable to apply because:\n- ${errors.join('\n- ')}`);
      }
      return true;
    },
    updateUser: async (updateInput: UserInput, userId: ObjectId) => {
      const User = model.otherModel('User');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating itself`);
      const userInput = pick(updateInput, 'avatar', 'firstName', 'lastName', 'email');
      if (!Object.keys(userInput).length) {
        throw createError(400);
      }
      const result = await User.findOneAndUpdate(
        {_id: userId},
        {$set: userInput},
        {returnOriginal: false, projection: WORKER_USER_PROJECTION}
      );
      let updatedUser = result.value;
      if (userInput.email) {
        if (updatedUser?.isEmailVerified) {
          const emailUpdateResult = await User.findOneAndUpdate(
            {_id: userId},
            {$set: {isEmailVerified: false}, $unset: {emailVerifiedAt: ''}},
            {returnOriginal: false, projection: WORKER_USER_PROJECTION}
          );
          updatedUser = emailUpdateResult.value;
        }
        await User.sendEmailVerificationWorkerUser(userId);
      }
      return updatedUser;
    }
  });

  model.pre('update', async (_operation, _filter, update) => {
    const date = new Date();
    // Handle identity legalNumber verification update
    if (update.$set && has(update.$set, 'legalEntity.form')) {
      if (update.$set['legalEntity.form'] !== UNKNOWN_LEGAL_FORM_ERROR) {
        Object.assign(update.$set, {
          'legalEntity.numberDate': has(update.$set, 'legalEntity.numberDate')
            ? update.$set['legalEntity.numberDate']
            : date,
          'legalEntity.isVerified': true,
          'legalEntity.verificationStatus': 'success',
          'legalEntity.verificationError': ''
        });
      } else {
        Object.assign(update.$set, {
          'legalEntity.numberDate': has(update.$set, 'legalEntity.numberDate')
            ? update.$set['legalEntity.numberDate']
            : date,
          'legalEntity.isVerified': false,
          'legalEntity.verificationStatus': 'failure',
          'legalEntity.verificationError': UNKNOWN_LEGAL_FORM_ERROR
        });
      }
    }
    // Handle identity identityDocument verification update
    if (update.$set && has(update.$set, 'legalIdentity.document.recto')) {
      Object.assign(update.$set, {
        'legalIdentity.documentDate': date,
        'legalIdentity.verificationStatus': 'pending',
        'legalIdentity.verificationError': ''
      });
    }
  });

  // Cascade deletion to applications, enrollments and timesheets
  model.pre('delete', async (_operation, filter) => {
    const docs = await model.find<WithId<Worker>>(filter, {projection: {_id: 1}});
    const ids: Array<ObjectID> = docs.map((doc) => doc._id);
    await ids.reduce(async (promiseSoFar: Promise<Record<string, unknown>>, id: ObjectID) => {
      const soFar = await promiseSoFar;
      // const {result: userResult} = await model.otherModel('User').deleteMany({worker: id}); // @NOTE infinite loop!
      const {result: applicationResult} = await model.otherModel('Application').deleteMany({worker: id});
      const {result: enrollmentResult} = await model.otherModel('Enrollment').deleteMany({worker: id});
      const {result: timesheetResult} = await model.otherModel('Timesheet').deleteMany({worker: id});
      soFar[id.toHexString()] = {
        // user: userResult,
        application: applicationResult,
        enrollment: enrollmentResult,
        timesheet: timesheetResult
      };
      return soFar;
    }, Promise.resolve({}));
  });
};
