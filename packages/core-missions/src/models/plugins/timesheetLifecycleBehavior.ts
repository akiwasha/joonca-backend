import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {wardenQueue} from '@joonca/service-warden';
import {Enrollment, ExpenseReport, ShortId, Timesheet, TimesheetCorrection, User} from '@joonca/typings';
import {Input, Model, Populated, Vacated} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {isPlainObject, pick} from 'lodash';
import log, {chalkString} from 'src/utils/logger';

export const timesheetLifecycleBehavior = (model: Model<Timesheet>): void => {
  const timesheetModel = model;
  const enrollmentModel = model.otherModel<Enrollment>('Enrollment');
  const missionModel = model.otherModel<Mission>('Mission');

  model.addStatics({
    // @NOTE A worker is correcting an existing timesheet
    workerCorrect: async (
      timesheetSid: ShortId,
      user: Pick<Populated<User>, '_id' | 'username' | 'worker'>,
      correction: Partial<TimesheetCorrection>
    ) => {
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
      const timesheet = await timesheetModel.findOne({_sid: timesheetSid});
      if (!timesheet) {
        throw createError(404);
      }
      const {status, workPeriods: existingWorkPeriods} = timesheet;
      // Check required statuses
      if (status !== 'submitted') {
        throw createError(412, `Unhandled status="${status}"`);
      }
      // Check strict equality
      if (JSON.stringify(nextWorkPeriods) === JSON.stringify(existingWorkPeriods)) {
        throw createError(400, `workPeriods not changed`);
      }

      // Perform operation
      const {result} = await timesheetModel.updateOne(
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
    workerValidate: async (
      timesheetSid: ShortId,
      user: Pick<Populated<User>, '_id' | 'username' | 'worker'>,
      customNumber: string
    ) => {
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
      const timesheet = await timesheetModel.findOne<Vacated<Timesheet>>(
        {_sid: timesheetSid},
        {population: {expenseReport: 1}}
      );
      if (!timesheet) {
        throw createError(404);
      }
      const {status, enrollment: enrollmentId} = timesheet;
      // Check required statuses
      if (status !== 'submitted') {
        throw createError(412, `Unhandled status="${status}"`);
      }

      // Perform operation
      const {result} = await timesheetModel.updateOne(
        {_sid: timesheetSid},
        {
          $set: {status: 'validated', validatedAt: new Date(), statusRole: 'worker', updatedBy: userId, customNumber}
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

      const expenseReport = timesheet.expenseReport as unknown as ExpenseReport | undefined;
      if (expenseReport && !expenseReport.isClosed) {
        log.info(
          `Aborting invoice creation because expense report with sid=${chalkString(
            expenseReport._sid
          )} is not closed yet`
        );
        await enrollmentModel.updateOne(
          {_id: enrollmentId},
          {
            $set: {status: 'completedWithPendingExpenses', updatedBy: userId}
          }
        );
        return {ok: 1, n: 1, expenseReport: {isNotApproved: true}};
      }

      // Close enrollment
      const {result: enrollmentResult} = await enrollmentModel.updateOne(
        {_id: enrollmentId},
        {
          $set: {status: 'completed', updatedBy: userId}
        }
      );
      if (!enrollmentResult.n) {
        throw createError(412);
      }

      // Notify providers
      const {provider} = timesheet;
      if (provider === 'ivalis') {
        await ivalisWorkersQueue.add('validateIvalisTimesheet', {timesheetSid});
      }

      log.info(
        `Timesheet lifecycle: Creating invoice for timesheet _sid=${timesheetSid} with customNumber=${customNumber}`
      );
      // Create invoice
      await wardenQueue.add('createInvoiceFromTimesheet', {timesheetSid, customNumber});

      return {ok: 1, n: 1};
    },
    // @NOTE A client is sending a filled timesheet
    clientSend: async (timesheetSid: ShortId, user: Pick<Populated<User>, '_id' | 'username' | 'client'>) => {
      const {_id: userId, username} = user;
      assert(user.client, 'Missing required `user.client`');
      const {_id: clientId} = user.client;
      log.info(
        `Client with id=${chalkString(clientId)} (user.username=${chalkString(username)}) is sending a new timesheet`
      );
      // Fetch and check timesheet
      const timesheet = await timesheetModel.findOne<Vacated<Timesheet>>({_sid: timesheetSid});
      if (!timesheet) {
        throw createError(404);
      }
      const {status, enrollment: enrollmentId} = timesheet;
      // Check required statuses
      if (status !== 'draft') {
        throw createError(412, `Unhandled status="${status}"`);
      }

      const nextStatus = 'submitted';
      const session = model.startSession();
      session.startTransaction();

      try {
        // Perform operation
        const {result} = await timesheetModel.updateOne(
          {_sid: timesheetSid},
          {
            $set: {status: nextStatus, statusRole: 'client', updatedBy: userId}
          },
          {session}
        );
        if (!result.n) {
          throw createError(412);
        }
        log.info(
          `Client with id=${chalkString(clientId)} (user.username=${chalkString(
            username
          )}) has submitted its timesheet=${chalkString(timesheetSid)}`
        );

        // Update enrollment
        const Enrollment = timesheetModel.otherModel('Enrollment');
        const {result: enrollmentResult} = await Enrollment.updateOne(
          {_id: enrollmentId},
          {
            $set: {status: 'performed', updatedBy: userId}
          },
          {session}
        );
        if (!enrollmentResult.n) {
          throw createError(412);
        }
        await session.commitTransaction();
        session.endSession();
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }

      if (nextStatus === 'submitted') {
        await notificationsQueue.add('notifyWorkerAboutSubmittedTimesheet', {timesheetSid});
      }

      return {ok: 1, n: 1};
    },
    // @NOTE A client is creating a new timesheet
    clientCreate: async (user: Pick<Populated<User>, '_id' | 'username' | 'client'>, body: Input<Timesheet>) => {
      const {_id: userId, username} = user;
      assert(user.client, 'Missing required `user.client`');
      const {_id: clientId} = user.client;
      log.info(
        `Client with id=${chalkString(clientId)} (user.username=${chalkString(username)}) is creating a new timesheet`
      );
      const {enrollment: enrollmentSid, wasFullfilled, wasBlacklisted, ...otherProps} = body;
      if (!enrollmentSid) {
        throw createError(400, 'Missing enrollment');
      }
      const enrollment = await timesheetModel.otherModel('Enrollment').findOne<Vacated<Enrollment>>(
        {_sid: enrollmentSid},
        {
          projection: {
            _id: 1,
            status: 1,
            organization: 1,
            mission: 1,
            position: 1,
            worker: 1,
            user: 1,
            orderForm: 1,
            expenseReport: 1
          },
          population: {mission: {_sid: 1, status: 1}}
        }
      );
      if (!enrollment) {
        throw createError(404, 'Enrollment not found');
      }
      if (!enrollment.orderForm) {
        throw createError(404, 'Order form not found');
      }

      // First end mission
      const {_sid: missionSid, status: missionStatus} = enrollment.mission;
      if (missionStatus !== 'ended') {
        await missionModel.end(missionSid, user);
      }

      // const {status} = enrollment;
      // if (status !== 'confirmed') {
      //   throw createError(412, `Unhandled status="${status}"`);
      // }
      const session = model.startSession();
      session.startTransaction();
      let timesheetId: Timesheet['_id'] | null = null;
      let timesheetSid: Timesheet['_sid'] | null = null;
      try {
        if (wasFullfilled) {
          // Insert new timesheet
          const {ops} = await timesheetModel.insertOne(
            {
              wasFullfilled,
              wasBlacklisted,
              ...otherProps,
              ...pick(enrollment, 'position', 'organization', 'worker'),
              status: 'draft',
              mission: enrollment.mission._id!,
              enrollment: enrollment._id!,
              worker: enrollment.worker,
              user: enrollment.user,
              orderForm: enrollment.orderForm,
              ...(enrollment.expenseReport && {expenseReport: enrollment.expenseReport})
            },
            {session}
          );
          const timesheet = ops[0];
          timesheetId = timesheet._id;
          timesheetSid = timesheet._sid;
        }
        // Update enrollment
        const {result: updateEnrollmentResult} = await timesheetModel.otherModel('Enrollment').updateOne(
          {_id: enrollment._id},
          {
            $set: {
              ...(timesheetId ? {timesheet: timesheetId} : {}),
              status: wasFullfilled ? 'performed' : 'deserted',
              wasFullfilled,
              wasBlacklisted,
              updatedBy: userId
            }
          },
          {session}
        );
        // Update orderForm
        await timesheetModel.otherModel('OrderForm').updateOne(
          {_id: enrollment.orderForm},
          {
            $set: {
              ...(timesheetId ? {timesheet: timesheetId} : {}),
              updatedBy: userId
            }
          },
          {session}
        );
        await session.commitTransaction();
        session.endSession();
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
      return {ok: 1, n: 1, timesheet: timesheetSid};
    }
  });
};

/*
IVALIS
correction acceptée -> "pending": true à "pending": false -> validate
correction supprimée -> plus d'idExternal dans la liste
correction modifiée -> "pending": false -> mais différente

*/
