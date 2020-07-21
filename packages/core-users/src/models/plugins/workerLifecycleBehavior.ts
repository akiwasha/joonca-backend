// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
// import {notificationsQueue} from '@joonca/bridge-notifications';
// import createError from 'http-errors';
// import assert from 'assert';
import {Model, OperationMap, ObjectId} from '@mongozest/core';
import {FilterQuery, CommonOptions, ObjectID} from 'mongodb';
import log, {chalkString} from 'src/utils/logger';
import {has, isEmpty, pick} from 'lodash';
import assert from 'assert';
import createError from 'http-errors';
import {Worker} from 'src/models/worker';
import {IS_PROD} from 'src/config/env';
import {WORKER_USER_PROJECTION} from 'src/config/api';

export default function workerLifecycleBehavior<TSchema extends Worker>(model: Model<TSchema>) {
  const Worker = model;
  model.addStatics({
    checkIfAllowedToApply: async (workerId: ObjectId) => {
      assert(workerId, 'Missing required `workerId`');
      log.info(`Worker with id=${chalkString(workerId.toHexString())} is being checked if allowed to apply`);

      const worker = await Worker.findOne({_id: workerId}, {});
      if (!worker) {
        throw createError(404);
      }

      // Skip checks unless we are in production
      if (!IS_PROD) {
        return true;
      }

      const errors = [];

      // Must have an experience
      // if (isEmpty(worker.experiences)) {
      //   errors.push('Worker must have filled at least one experience to apply');
      // }
      // Must have a certificate
      if (isEmpty(worker.certificates)) {
        errors.push('Worker must have filled at least one experience to apply');
      }
      // Must have a language
      if (isEmpty(worker.languages)) {
        errors.push('Worker must have filled at least one known language to apply');
      }
      // Must have a valid legalEntity
      if (isEmpty(worker.legalEntity) || !worker.legalEntity.number) {
        errors.push('Worker must have filled its legal entity information');
      } else if (!worker.legalEntity.isVerified) {
        errors.push('Worker legal entity has not been verified yet');
      }
      // Must have a valid legalIdentity
      if (isEmpty(worker.legalIdentity) || !worker.legalIdentity.document) {
        errors.push('Worker must have filled its legal identity document');
      } else if (!worker.legalIdentity.isVerified) {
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
      const {value: updatedUser} = await User.findOneAndUpdate(
        {_id: userId},
        {$set: userInput},
        {returnOriginal: false, projection: WORKER_USER_PROJECTION}
      );
      return updatedUser;
    }
  });

  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    const date = new Date();
    // Handle identity legalNumber verification update
    if (update.$set && has(update.$set, 'legalEntity.number')) {
      Object.assign(update.$set, {
        'legalEntity.numberDate': date,
        'legalEntity.verificationStatus': 'pending',
        'legalEntity.verificationError': ''
      });
    }
    // Handle identity identityDocument verification update
    if (update.$set && has(update.$set, 'legalIdentity.document')) {
      Object.assign(update.$set, {
        'legalIdentity.documentDate': date,
        'legalIdentity.verificationStatus': 'pending',
        'legalIdentity.verificationError': ''
      });
    }
  });

  // Cascade deletion to applications, enrollments and timesheets
  model.pre('delete', async (filter: FilterQuery<TSchema>, options: CommonOptions, operation: OperationMap) => {
    const docs = await model.find(filter, {projection: {_id: 1}});
    const ids: Array<ObjectID> = docs.map((doc) => doc._id);
    await ids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, id: ObjectID) => {
      const soFar = await promiseSoFar;
      // const {result: userResult} = await model.otherModel('User').deleteMany({worker: id}); // @NOTE infinite loop!
      const {result: applicationResult} = await model.otherModel('Application').deleteMany({worker: id});
      const {result: enrollmentResult} = await model.otherModel('Enrollment').deleteMany({worker: id});
      const {result: timesheetResult} = await model.otherModel('Timesheet').deleteMany({worker: id});
      soFar[id] = {
        // user: userResult,
        application: applicationResult,
        enrollment: enrollmentResult,
        timesheet: timesheetResult
      };
      return soFar;
    }, Promise.resolve({}));
  });
}
