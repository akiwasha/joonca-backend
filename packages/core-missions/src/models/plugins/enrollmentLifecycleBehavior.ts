import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {wardenQueue} from '@joonca/service-warden';
import type {Enrollment, Mission, ShortId, User} from '@joonca/typings';
import {Input, Model, Populated} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {WORKER_TIMESHEETS_PROJECTION} from 'src/config/api';
import {createUTCDate} from 'src/utils/date';
import log, {chalkString} from 'src/utils/logger';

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

export const enrollmentLifecycleBehavior = (model: Model<Enrollment>): void => {
  const enrollmentModel = model;
  const missionModel = enrollmentModel.otherModel<Mission>('Mission');

  const validateMission = (mission: Mission | null): void => {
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
    if (currentDate.getTime() > enrollmentDeadline!.getTime()) {
      throw createError(400, 'Enrollment deadline passed');
    }
  };

  const validateEnrollment = (enrollment: Populated<Enrollment> | null): void => {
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

  const checkEnrollmentBySid = async (enrollmentSid: ShortId): Promise<Populated<Enrollment>> => {
    const enrollment = await enrollmentModel.findOne<Populated<Enrollment>>(
      {_sid: enrollmentSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    validateEnrollment(enrollment);
    validateMission(enrollment!.mission);
    return enrollment!;
  };

  model.addStatics({
    // @NOTE A worker is cancelling an existing enrollment for a mission
    workerAbort: async (enrollmentSid: ShortId, user: Pick<Populated<User>, '_id' | 'username' | 'worker'>) => {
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
      const {result} = await enrollmentModel.updateOne(
        {_sid: enrollmentSid, status: 'confirmed'},
        {
          $set: {status: 'aborted', updatedBy: userId}
        }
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
      const {provider, providerId} = enrollment;
      if (provider === 'ivalis') {
        await ivalisWorkersQueue.add('expelWorkerToIvalisOrder', {enrollmentSid: enrollment._sid, providerId});
      }

      // Wait 5s to start application dequeue to prevent provider related race conditions
      await wardenQueue.add('dequeueApplications', {missionSid: enrollment.mission._sid}, {delay: 5e3});

      return {ok: 1, n: 1};
    },
    // @NOTE A worker is archiving a closed enrollment for a mission
    workerArchive: async (enrollmentSid: string, user: Populated<User>) => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is archiving enrollment=${chalkString(enrollmentSid)}`
      );
      // Fetch and check enrollment
      const enrollment = await enrollmentModel.findOne(
        {_sid: enrollmentSid},
        {population: {mission: MISSION_QUERY_PROJECTION}}
      );
      if (!enrollment) {
        throw createError(404);
      }
      const {_id: enrollmentId, isClosed} = enrollment;
      // Check required statuses
      if (!isClosed) {
        throw createError(412, `Can't archive an open enrollment`);
      }
      // Perform operation
      const {result} = await enrollmentModel.updateOne(
        {_id: enrollmentId, isClosed: true},
        {
          $set: {isArchivedByWorker: true}
        }
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has archived its enrollment=${chalkString(enrollmentSid)}`
      );
      return {ok: 1, n: 1};
    },
    clientCancel: async (
      enrollmentSid: ShortId,
      user: Pick<Populated<User>, '_id' | 'username' | 'client'>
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
      const {result} = await enrollmentModel.updateOne(
        {_sid: enrollmentSid, status: 'confirmed'},
        {
          $set: {status: 'cancelled', updatedBy: userId}
        }
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Client with id=${chalkString(clientId)} (user.username=${chalkString(
          username
        )}) has aborted its enrollment=${chalkString(enrollmentSid)}`
      );

      // Notify providers
      const {provider, providerId} = enrollment;
      if (provider === 'ivalis') {
        await ivalisWorkersQueue.add('expelWorkerToIvalisOrder', {enrollmentSid, providerId});
      }

      // Wait 5s to start application dequeue to prevent provider related race conditions
      await wardenQueue.add('dequeueApplications', {missionSid: enrollment.mission._sid}, {delay: 5e3});

      // Notify worker
      await notificationsQueue.add('notifyWorkerAboutCancelledEnrollment', {enrollmentSid});

      return {ok: 1, n: 1};
    },
    getTimesheet: async (enrollmentSid: string, user: Pick<User, '_id'>) => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {_id: userId} = user;
      assert(userId, 'Missing required `userId`');
      // Fetch and check enrollment
      const enrollment = await enrollmentModel.findOne(
        {_sid: enrollmentSid},
        {projection: {_id: 1, timesheet: 1, user: 1}}
      );
      if (!enrollment) {
        throw createError(404);
      }
      const {_id: enrollmentId, timesheet: timesheetId, user: enrollmentUserId} = enrollment as Input<Enrollment>;
      if (!timesheetId) {
        throw createError(404);
      }
      if (!userId.equals(enrollmentUserId)) {
        throw createError(403);
      }
      // Perform operation
      const Timesheet = enrollmentModel.otherModel('Timesheet');
      const timesheet = await Timesheet.findOne({enrollment: enrollmentId}, {projection: WORKER_TIMESHEETS_PROJECTION});
      if (!timesheet) {
        throw createError(412);
      }
      return timesheet;
    }
  });

  // Forbid conflicting enrollments
  // @NOTE Disabled for now as it's causing more issues than it solves
  // model.pre('insert', async (_op, doc) => {
  //   const {worker: workerId, mission: missionId} = doc as Input<Enrollment>;
  //   const currentMission = await missionModel.findById(missionId, {projection: {startsAt: 1, endsAt: 1}});
  //   if (!currentMission) {
  //     throw createError(400);
  //   }
  //   const existingWorkerEnrollments = await enrollmentModel.find<Populated<Enrollment>>(
  //     {worker: workerId, isClosed: false},
  //     {projection: {_sid: 1}, population: {mission: {startsAt: 1, endsAt: 1}}}
  //   );
  //   const hasConflictingEnrollment = existingWorkerEnrollments.some(({mission}) => {
  //     // const isOutOfBonds = mission.startsAt > currentMission.endsAt || mission.endsAt < currentMission.startsAt;
  //     const hasOverlapingBounds =
  //       mission.startsAt! <= currentMission.endsAt! && mission.endsAt! >= currentMission.startsAt!;
  //     return hasOverlapingBounds;
  //   });
  //   if (hasConflictingEnrollment) {
  //     throw createError(412, 'Existing enrollment overlaps this mission dates');
  //   }
  // });

  // Create an order form every time an enrollment is created
  model.post('insert', async (_operation, document) => {
    const {_sid: enrollmentSid, mission: missionId} = document as Input<Enrollment>;
    const currentMission = await missionModel.findById(missionId, {projection: {isCarrefourMission: 1}});
    if (currentMission?.isCarrefourMission) {
      // orderForm creation is triggered differently for Carrefour missions
      return;
    }
    await wardenQueue.add('createOrderFormFromEnrollment', {enrollmentSid});
  });

  // Cascade deletion to applications & providers
  model.pre('delete', async (_operation, filter) => {
    const docs = await model.find(filter, {projection: {_id: 1, _sid: 1, status: 1, provider: 1, providerId: 1}});
    // Cascade deletion to providers
    await docs.reduce(async (promiseSoFar: Promise<Record<string, void>>, doc) => {
      const soFar = await promiseSoFar;
      if (doc.provider === 'ivalis') {
        if (doc.status === 'confirmed') {
          // isConfirmed?
          const {_sid: enrollmentSid, providerId} = doc;
          await ivalisWorkersQueue.add('expelWorkerToIvalisOrder', {enrollmentSid, providerId});
        }
      }
      return soFar;
    }, Promise.resolve({}));
  });
};
