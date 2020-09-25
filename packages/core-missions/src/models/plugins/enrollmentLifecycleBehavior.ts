import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
import {Model, OperationMap} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {WORKER_TIMESHEETS_PROJECTION} from 'src/config/api';
import {createUTCDate} from 'src/utils/date';
import log, {chalkString} from 'src/utils/logger';
import {MissionSchema} from '../mission';
import {FilterQuery, CommonOptions, ObjectId} from 'mongodb';
import type {Enrollment, ShortId, User} from 'src/typings';

const MISSION_QUERY_PROJECTION = {
  _id: 1,
  _sid: 1,
  position: 1,
  organization: 1,
  enrollmentDeadline: 1,
  status: 1,
  startsAt: 1,
  endsAt: 1,
  isClosed: 1
};

export const enrollmentLifecycleBehavior = <TSchema extends Enrollment = Enrollment>(model: Model<TSchema>): void => {
  const EnrollmentModel = model;

  const validateMission = (mission: MissionSchema): void => {
    // Missing?
    if (!mission) {
      throw createError(404, 'Mission not found');
    }
    // Closed?
    const {isClosed} = mission;
    if (isClosed) {
      throw createError(400, 'Mission is closed');
    }
    // Deadline?
    const {enrollmentDeadline} = mission;
    const currentDate = createUTCDate();
    if (currentDate.getTime() > enrollmentDeadline.getTime()) {
      throw createError(400, 'Enrollment deadline passed');
    }
  };

  const validateEnrollment = (enrollment: Enrollment): void => {
    // Missing?
    if (!enrollment) {
      throw createError(404, 'Enrollment not found');
    }
    // Closed?
    const {isClosed} = enrollment;
    if (isClosed) {
      throw createError(400, 'Enrollment is closed');
    }
  };

  const checkEnrollmentBySid = async (enrollmentSid: ShortId) => {
    const enrollment = await EnrollmentModel.findOne(
      {_sid: enrollmentSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    validateEnrollment(enrollment);
    validateMission(enrollment.mission);
    return enrollment;
  };

  model.addStatics({
    // @NOTE A worker is cancelling an existing enrollment for a mission
    workerAbort: async (enrollmentSid: ShortId, user: Pick<User, '_id' | 'username' | 'worker'>) => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is aborting enrollment=${chalkString(enrollmentSid)}`
      );
      // Fetch and check enrollment
      const enrollment = await checkEnrollmentBySid(enrollmentSid);
      const {status} = enrollment;
      // Check required statuses
      if (status !== 'confirmed') {
        throw createError(412, `Unhandled status="${status}"`);
      }

      // Perform operation
      const {result} = await EnrollmentModel.updateOne(
        {_sid: enrollmentSid, status: 'confirmed'},
        {
          $set: {status: 'aborted', updatedBy: userId}
        },
        {returnOriginal: false}
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has aborted its enrollment=${chalkString(enrollmentSid)}`
      );

      // Notify providers
      const {provider} = enrollment;
      if (provider === 'ivalis') {
        await ivalisWorkersQueue.add('expelWorkerToIvalisOrder', {enrollmentSid: enrollment._sid});
      }

      return {ok: 1, n: 1};
    },
    clientCancel: async (
      enrollmentSid: ShortId,
      user: Pick<User, '_id' | 'username' | 'client'>
    ): Promise<{ok: 1; n: 1}> => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {_id: userId, username} = user;
      assert(user.client, 'Missing required `user.client`');
      const {_id: clientId} = user.client;
      log.info(
        `Client with id=${chalkString(clientId)} (user.username=${chalkString(
          username
        )}) is cancelling enrollment=${chalkString(enrollmentSid)}`
      );
      // Fetch and check enrollment
      const enrollment = await checkEnrollmentBySid(enrollmentSid);
      const {status} = enrollment;
      // Check required statuses
      if (status !== 'confirmed') {
        throw createError(412, `Unhandled status="${status}"`);
      }

      // Perform operation
      const {result} = await EnrollmentModel.updateOne(
        {_sid: enrollmentSid, status: 'confirmed'},
        {
          $set: {status: 'cancelled', updatedBy: userId}
        },
        {returnOriginal: false}
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Client with id=${chalkString(clientId)} (user.username=${chalkString(
          username
        )}) has aborted its enrollment=${chalkString(enrollmentSid)}`
      );

      // Notify worker
      // @TODO

      return {ok: 1, n: 1};
    },
    getTimesheet: async (enrollmentSid: string, user: Pick<User, '_id'>) => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {_id: userId} = user;
      assert(userId, 'Missing required `userId`');
      // Fetch and check enrollment
      const enrollment = await EnrollmentModel.findOne(
        {_sid: enrollmentSid},
        {projection: {_id: 1, timesheet: 1, user: 1}}
      );
      const {_id: enrollmentId, timesheet: timesheetId, user: enrollmentUserId} = enrollment;
      if (!timesheetId) {
        throw createError(404);
      }
      if (!userId.equals(enrollmentUserId)) {
        throw createError(403);
      }
      // Perform operation
      const Timesheet = EnrollmentModel.otherModel('Timesheet');
      const timesheet = await Timesheet.findOne({enrollment: enrollmentId}, {projection: WORKER_TIMESHEETS_PROJECTION});
      if (!timesheet) {
        throw createError(412);
      }
      return timesheet;
    }
  });

  // Forbid conflicting enrollments
  model.pre('insert', async (doc: TSchema) => {
    const {worker: workerId, mission: missionId} = doc;
    const currentMission = await model
      .otherModel('Mission')
      .findById(missionId, {projection: {startsAt: 1, endsAt: 1}});
    const existingWorkerEnrollments = await model.find(
      {worker: workerId, isClosed: false},
      {projection: {_sid: 1}, population: {mission: {startsAt: 1, endsAt: 1}}}
    );
    const hasConflictingEnrollment = existingWorkerEnrollments.some(({mission}) => {
      // const isOutOfBonds = mission.startsAt > currentMission.endsAt || mission.endsAt < currentMission.startsAt;
      const hasOverlapingBounds =
        mission.startsAt <= currentMission.endsAt && mission.endsAt >= currentMission.startsAt;
      return hasOverlapingBounds;
    });
    if (hasConflictingEnrollment) {
      throw createError(412, 'Existing enrollment overlaps this mission dates');
    }
  });

  // Cascade deletion to applications & providers
  model.pre('delete', async (filter: FilterQuery<TSchema>, options: CommonOptions, operation: OperationMap) => {
    const docs = await model.find(filter, {projection: {_id: 1, _sid: 1, status: 1, provider: 1}});
    // Cascade deletion to providers
    await docs.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, doc: TSchema) => {
      const soFar = await promiseSoFar;
      if (doc.provider === 'ivalis') {
        if (doc.status === 'confirmed') {
          // isConfirmed?
          const {_sid: enrollmentSid} = doc;
          await ivalisWorkersQueue.add('expelWorkerToIvalisOrder', {enrollmentSid});
        }
      }
      return soFar;
    }, Promise.resolve({}));
  });
};
