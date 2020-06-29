import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
import {wardenQueue} from '@joonca/service-warden';
import {Model} from '@mongozest/core';
// import {ObjectId} from 'mongodb';
import assert from 'assert';
import createError from 'http-errors';
import {isPlainObject} from 'lodash';
import log, {chalkString} from 'src/utils/logger';
import {Timesheet} from '../timesheet';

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
            correction: {workPeriods: nextWorkPeriods, comment, date: new Date(), status: 'pending'}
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
      const {_id: workerId, bankAccount} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is validating timesheet=${chalkString(timesheetSid)}`
      );
      if (!bankAccount || !bankAccount.iban) {
        throw createError(400, 'Missing worker IBAN');
      }
      // Fetch and check timesheet
      const timesheet = await Timesheet.findOne({_sid: timesheetSid});
      if (!timesheet) {
        throw createError(404);
      }
      const {status, enrollment: enrollmentId} = timesheet;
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

      // Close enrollment
      const Enrollment = Timesheet.otherModel('Enrollment');
      const {result: enrollmentResult} = await Enrollment.updateOne(
        {_id: enrollmentId},
        {
          $set: {status: 'completed', updatedBy: userId}
        }
      );
      if (!enrollmentResult.n) {
        throw createError(412);
      }

      // Create invoice
      await wardenQueue.add('createInvoiceFromTimesheet', {timesheetSid});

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
