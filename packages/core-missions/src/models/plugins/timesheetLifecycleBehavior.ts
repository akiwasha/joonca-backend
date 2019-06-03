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
import TimesheetModel from '../timesheet';
import {Timesheet} from '../timesheet';
import {Model} from '@mgcrea/mongozest';
import {isPlainObject, pick, isEmpty} from 'lodash';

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

export default function timesheetLifecycleBehavior<TSchema extends Timesheet>(model: Model<TSchema>) {
  const Timesheet = model;

  // const validateMission = (mission: MissionSchema, {checkEnrollmentDate = false} = {}): void => {
  //   // Missing?
  //   if (!mission) {
  //     throw createError(404, 'Mission not found');
  //   }
  //   // Closed?
  //   const {isClosed} = mission;
  //   if (isClosed) {
  //     throw createError(400, 'Mission is closed');
  //   }
  //   // Deadline?
  //   const {enrollmentDeadline} = mission;
  //   const currentDate = createUTCDate();
  //   if (currentDate.getTime() > enrollmentDeadline.getTime()) {
  //     throw createError(400, 'Enrollment deadline passed');
  //   }
  // };

  // const validateEnrollment = (enrollment: EnrollmentSchema): void => {
  //   // Missing?
  //   if (!enrollment) {
  //     throw createError(404, 'Application not found');
  //   }
  //   // Closed?
  //   const {isClosed} = enrollment;
  //   if (isClosed) {
  //     throw createError(400, 'Application is terminated');
  //   }
  // };

  // const checkEnrollmentBySid = async (enrollmentSid: string) => {
  //   const enrollment = await Enrollment.findOne(
  //     {_sid: enrollmentSid},
  //     {population: {mission: MISSION_QUERY_PROJECTION}}
  //   );
  //   validateEnrollment(enrollment);
  //   validateMission(enrollment.mission);
  //   return enrollment;
  // };

  // const getTimesheetByEnrollmentSidForUser = async (enrollmentSid: string, user: {[s: string]: any}) => {
  //   assert(enrollmentSid, 'Missing required `enrollmentSid`');
  //   const {_id: userId} = user;
  //   assert(userId, 'Missing required `userId`');
  //   // Fetch and check enrollment
  //   const enrollment = await Enrollment.findOne({_sid: enrollmentSid}, {projection: {_id: 1, timesheet: 1, user: 1}});
  //   const {_id: enrollmentId, timesheet: timesheetId, user: enrollmentUserId} = enrollment;
  //   if (!timesheetId) {
  //     throw createError(404);
  //   }
  //   if (!userId.equals(enrollmentUserId)) {
  //     throw createError(403);
  //   }
  //   // Perform operation
  //   const Timesheet = Enrollment.otherModel('Timesheet');
  //   const timesheet = await Timesheet.findOne({enrollment: enrollmentId}, {projection: WORKER_TIMESHEETS_PROJECTION});
  //   if (!timesheet) {
  //     throw createError(412);
  //   }
  //   return timesheet;
  // };

  model.addStatics({
    // @NOTE A worker is correcting an existing timesheet
    workerCorrect: async (timesheetSid: string, user: {[s: string]: any}, correction: Partial<Timesheet>) => {
      assert(timesheetSid, 'Missing required `timesheetSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is correcting timesheet=${chalkString(timesheetSid)}`
      );
      // Validate correction
      if (!correction || !isPlainObject(correction)) {
        throw createError(400);
      }
      const {workPeriods, comment} = correction;
      if (!Array.isArray(workPeriods) || !workPeriods.length) {
        throw createError(400);
      }
      // Cast as UTC local date (eg. append Z suffix)
      // @TODO plugin?
      const nextWorkPeriods = workPeriods.map(({startDate, endDate}) => ({
        startDate: /Z$/.test(startDate) ? startDate : `${startDate}Z`,
        endDate: /Z$/.test(endDate) ? endDate : `${endDate}Z`
      }));
      // Fetch and check timesheet
      const timesheet = await Timesheet.findOne({_sid: timesheetSid});
      if (!timesheet) {
        throw createError(404);
      }
      const {status, workPeriods: existingWorkPeriods} = timesheet;
      // Check required statuses
      if (status !== 'created') {
        throw createError(412, `Unhandled status="${status}"`);
      }
      // Check strict equality
      if (JSON.stringify(nextWorkPeriods) === JSON.stringify(existingWorkPeriods)) {
        throw createError(400, `workPeriods not changed`);
      }

      // Perform operation
      const {result} = await Timesheet.updateOne(
        {_sid: timesheetSid},
        {
          $set: {
            status: 'corrected',
            statusRole: 'worker',
            updatedBy: userId,
            correction: {workPeriods: nextWorkPeriods, comment, role: 'worker', date: new Date()}
          }
        }
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has corrected its timesheet=${chalkString(timesheetSid)}`
      );

      // Notify providers
      const {provider} = timesheet;
      if (provider === 'ivalis') {
        await ivalisWorkersQueue.add('correctIvalisTimesheet', {timesheetSid});
      }

      return {ok: 1, n: 1};
    },
    // @NOTE A worker is validating an existing timesheet
    workerValidate: async (timesheetSid: string, user: {[s: string]: any}) => {
      assert(timesheetSid, 'Missing required `timesheetSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is validating timesheet=${chalkString(timesheetSid)}`
      );
      // Fetch and check timesheet
      const timesheet = await Timesheet.findOne({_sid: timesheetSid});
      if (!timesheet) {
        throw createError(404);
      }
      const {status} = timesheet;
      // Check required statuses
      if (status !== 'created') {
        throw createError(412, `Unhandled status="${status}"`);
      }

      // Perform operation
      const {result} = await Timesheet.updateOne(
        {_sid: timesheetSid},
        {
          $set: {status: 'validated', validatedAt: new Date(), statusRole: 'worker', updatedBy: userId}
        }
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has validated its timesheet=${chalkString(timesheetSid)}`
      );

      // Notify providers
      const {provider} = timesheet;
      if (provider === 'ivalis') {
        await ivalisWorkersQueue.add('validateIvalisTimesheet', {timesheetSid});
      }

      return {ok: 1, n: 1};
    }
  });
}

/*

correction acceptée -> "pending": true à "pending": false -> validate
correction supprimée -> plus d'idExternal dans la liste
correction modifiée -> "pending": false -> mais différente

*/
