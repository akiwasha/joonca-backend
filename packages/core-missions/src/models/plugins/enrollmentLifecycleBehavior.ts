import {notificationsQueue} from '@joonca/bridge-notifications';
import log, {chalkString} from '@joonca/utils-logger';
import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
// import {ObjectId} from 'mongodb';
import assert from 'assert';
import createError from 'http-errors';
import {ObjectId} from 'mongodb';

import {createUTCDate} from 'src/utils/date';

import {MissionSchema} from '../mission';
import {EnrollmentSchema} from '../enrollment';
import {WORKER_TIMESHEETS_PROJECTION} from 'src/config/api';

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

export default function applicationLifecycleBehavior(model: Model) {
  const Enrollment = model;

  const validateMission = (mission: MissionSchema, {checkEnrollmentDate = false} = {}): void => {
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

  const validateEnrollment = (enrollment: EnrollmentSchema): void => {
    // Missing?
    if (!enrollment) {
      throw createError(404, 'Application not found');
    }
    // Closed?
    const {isClosed} = enrollment;
    if (isClosed) {
      throw createError(400, 'Application is terminated');
    }
  };

  const checkMissionBySid = async (missionSid: string, {checkEnrollmentDate = false} = {}) => {
    const Mission = Enrollment.otherModel('Mission');
    const mission = await Mission.findOne({_sid: missionSid}, {projection: MISSION_QUERY_PROJECTION});
    validateMission(mission, {checkEnrollmentDate});
    return mission;
  };

  const checkEnrollmentBySid = async (enrollmentSid: string) => {
    const enrollment = await Enrollment.findOne(
      {_sid: enrollmentSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    validateEnrollment(enrollment);
    validateMission(enrollment.mission);
    return enrollment;
  };

  model.addStatics({
    // @NOTE A worker is cancelling an existing enrollment for a mission
    workerAbort: async (enrollmentSid: string, user: {[s: string]: any}) => {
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
      const {result} = await Enrollment.updateOne(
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
    /*
    // @NOTE A worker is archiving a closed application for a mission
    workerArchive: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is archiving application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await Application.findOne(
        {_sid: applicationSid},
        {population: {mission: MISSION_QUERY_PROJECTION}}
      );
      const {_id: applicationId, isClosed} = application;
      // Check required statuses
      if (!isClosed) {
        throw createError(412, `Can't archive an open application`);
      }
      // Perform operation
      const {result} = await Application.updateOne(
        {_id: applicationId, isClosed: true},
        {
          $set: {isArchivedByWorker: true}
        },
        {returnOriginal: false}
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has archived its application=${chalkString(applicationSid)}`
      );
      return {ok: 1, n: 1};
    },
    */
    getTimesheet: async (enrollmentSid: string, user: {[s: string]: any}) => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      // Fetch and check enrollment
      const enrollment = await Enrollment.findOne({_sid: enrollmentSid}, {projection: {_id: 1, timesheet: 1, user: 1}});
      const {_id: enrollmentId, timesheet: timesheetId, user: enrollmentUserId} = enrollment;
      if (!timesheetId) {
        throw createError(404);
      }
      if (!userId.equals(enrollmentUserId)) {
        throw createError(403);
      }
      // Perform operation
      const Timesheet = Enrollment.otherModel('Timesheet');
      const timesheet = await Timesheet.findOne({enrollment: enrollmentId}, {projection: WORKER_TIMESHEETS_PROJECTION});
      if (!timesheet) {
        throw createError(412);
      }
      return timesheet;
    }
  });
}
