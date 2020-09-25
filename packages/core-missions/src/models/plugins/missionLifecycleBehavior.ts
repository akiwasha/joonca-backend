import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {ordersQueue as ivalisOrdersQueue} from '@joonca/bridge-ivalis';
import createError from 'http-errors';
import assert from 'assert';
import {Model, OperationMap} from '@mongozest/core';
import {FilterQuery, CommonOptions, ObjectId} from 'mongodb';
import {MissionSchema} from '../mission';
import {ApplicationSchema} from '../application';
import {EnrollmentSchema} from '../enrollment';

export default function missionApplicationBehavior<TSchema extends MissionSchema>(model: Model<TSchema>) {
  const Mission = model;
  model.addStatics({
    cancel: async (missionSid: string, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is cancelling mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await Mission.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, status: 1, isDraft: 1, isClosed: 1, provider: 1, startsAt: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {_id: missionId, isClosed, isDraft, startsAt, provider} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is already closed');
      }
      if (isDraft && provider === 'joonca') {
        throw createError(400, 'Mission is still a draft');
      }

      const nextStatus = 'cancelled';
      const wasLateCancelled = startsAt.getTime() < new Date().getTime() - 864e5;
      // First let's cancel the mission.
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid},
        {$set: {status: nextStatus, updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been ${nextStatus}`);
      // Notify client
      await notificationsQueue.add('notifyClientAboutCancelledMission', {missionSid});

      // Then cancel related applications
      const Application = Mission.otherModel('Application') as Model<ApplicationSchema>;
      // List applications still active
      const appplications = await Application.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id);
      // Then update them
      const {result: applicationsUpdateResult} = await Application.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: nextStatus, updatedBy: user._id}}
      );
      log.info(
        `${chalkNumber(
          applicationsUpdateResult.nModified
        )} applications have been cancelled along mission=${chalkString(missionSid)}`
      );

      // Then cancel related enrollments
      const Enrollment = Mission.otherModel('Enrollment') as Model<EnrollmentSchema>;
      // List applications still active
      const enrollments = await Enrollment.find({mission: missionId, isClosed: false}, {projection: {_id: 1, _sid: 1}});
      const enrollmentIds = enrollments.map((enrollment) => enrollment._id);
      // Then update them
      const {result: enrollmentsUpdateResult} = await Enrollment.updateMany(
        {_id: {$in: enrollmentIds}},
        {
          $set: {status: nextStatus, updatedBy: user._id},
          ...(wasLateCancelled ? {$addToSet: {blames: 'wasLateCancelled'}} : {})
        }
      );
      log.info(
        `${chalkNumber(enrollmentsUpdateResult.nModified)} enrollments have been cancelled along mission=${chalkString(
          missionSid
        )}`
      );

      // Finally push confirmation to client
      await notificationsQueue.add('notifyClientAboutCancelledMission', {missionSid});
      await notificationsQueue.add('notifyWorkersAboutCancelledMission', {missionSid});

      return {ok: 1, n: 1};
    },
    // Mission is terminated due to being unscheduled and past
    terminate: async (missionSid: string, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is terminating mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await Mission.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, status: 1, isDraft: 1, isClosed: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {isClosed, isDraft, status} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is already closed');
      }
      if (isDraft) {
        throw createError(400, 'Mission is still a draft');
      }
      if (status !== 'published') {
        throw createError(400, 'Mission must be published to be terminated');
      }
      const nextStatus = 'terminated';
      // First let's terminate the mission.
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isDraft: false, isClosed: false, status: 'published'},
        {$set: {status: nextStatus, updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been terminated`);
      // Notify client
      // @NOTE drop for now as it's useless for Ivalis
      // await notificationsQueue.add('notifyClientAboutTerminatedMission', {missionSid});

      // Then terminate related applications
      const Application = Mission.otherModel('Application') as Model<ApplicationSchema>;
      const {_id: missionId} = mission;
      // List applications still active // @NOTE boolean flag?
      const appplications = await Application.find(
        {mission: missionId, clientStatus: {$in: ['pending', 'reviewing', 'accepted']}},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id);
      const applicationSids = appplications.map((application) => application._sid);
      // Then update them
      const {result: updateResult} = await Application.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: nextStatus, updatedBy: user._id}}
      );
      log.info(
        `${chalkNumber(updateResult.nModified)} applications have been terminated along mission=${chalkString(
          missionSid
        )}`
      );

      return {ok: 1, n: 1};
    },
    // Mission is closed due to being ended sucessfully
    end: async (missionSid: string, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(username)}) is ending mission=${chalkString(
          missionSid
        )}`
      );
      // @TODO Use session?
      const mission = await Mission.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, status: 1, isDraft: 1, isClosed: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {_id: missionId, isClosed, status} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is already closed');
      }
      if (status !== 'scheduled') {
        throw createError(400, 'Mission must be scheduled to be ended');
      }
      const nextStatus = 'ended';
      // First let's end the mission.
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isClosed: false, status: 'scheduled'},
        {$set: {status: nextStatus, updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been ended`);
      // Notify client
      await notificationsQueue.add('notifyClientAboutEndedMission', {missionSid});

      // Then terminate any non-closed applications
      const Application = Mission.otherModel('Application') as Model<ApplicationSchema>;
      const appplications = await Application.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id);
      const {result: updateResult} = await Application.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: 'terminated', updatedBy: user._id}}
      );
      log.info(
        `${chalkNumber(updateResult.nModified)} applications have been terminated along mission=${chalkString(
          missionSid
        )}`
      );

      // and close any non-confirmed enrollments
      // @NOTE Can't find a valid scenario where this might be needed!
      // const Enrollment = Mission.otherModel('Enrollment') as Model<EnrollmentSchema>;
      // const enrollments = await Enrollment.find(
      //   {mission: missionId, status: {$ne: 'confirmed'}},
      //   {projection: {_id: 1, _sid: 1}}
      // );
      // const enrollmentIds = enrollments.map(enrollment => enrollment._id);
      // const {result: enrollmentUpdateResult} = await Enrollment.updateMany(
      //   {_id: {$in: enrollmentIds}},
      //   {$set: {status: 'terminated', updatedBy: user._id}}
      // );
      // log.info(
      //   `${chalkNumber(enrollmentUpdateResult.nModified)} enrollments have been terminated along mission=${chalkString(
      //     missionSid
      //   )}`
      // );

      return {ok: 1, n: 1};
    },
    publish: async (missionSid: string, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is publishing mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await Mission.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, status: 1, isClosed: 1, provider: 1, startsAt: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {isClosed, isPublished} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }
      if (isPublished) {
        throw createError(400, 'Mission is already published');
      }
      const {startsAt} = mission;
      if (startsAt < new Date()) {
        throw createError(400, 'Mission startDate is in the past');
      }

      // First let's publish the mission.
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isClosed: false},
        {$set: {status: 'published', updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been published`);

      // Notify client
      await notificationsQueue.add('notifyClientAboutPublishedMission', {missionSid});

      // Notify providers (if ! auto-accept)
      // if (mission.provider === 'ivalis') {
      //   await ivalisOrdersQueue.add('publishMissionFromIvalisOrder', {missionSid});
      // }

      return {ok: 1, n: 1};
    },
    schedule: async (missionSid: string, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is scheduling mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await Mission.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, status: 1, isClosed: 1, provider: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }

      // First let's schedule the mission.
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isClosed: false},
        {$set: {status: 'scheduled', updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been scheduled`);

      // Then schedule related applications
      const Application = Mission.otherModel('Application') as Model<ApplicationSchema>;
      const {_id: missionId} = mission;
      // First list them
      const appplications = await Application.find(
        {mission: missionId, clientStatus: 'accepted'},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id);
      const applicationSids = appplications.map((application) => application._sid);
      // Then update them
      const {result: updateResult} = await Application.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: 'scheduled', updatedBy: user._id}}
      );
      log.info(
        `${chalkNumber(updateResult.nModified)} applications have been scheduled along mission=${chalkString(
          missionSid
        )}`
      );

      // Notify providers (@deprecated)
      // if (mission.provider === 'ivalis') {
      //   await ivalisOrdersQueue.add('scheduleMissionFromIvalisOrder', {missionSid});
      // }

      // Notify workers
      await applicationSids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, sid: string) => {
        const soFar = await promiseSoFar;
        soFar[sid] = await notificationsQueue.add('notifyWorkerAboutScheduledMission', {applicationSid: sid});
        return soFar;
      }, Promise.resolve({}));

      return {ok: 1, n: 1};
    },
    reschedule: async (missionSid: string, missionUpdate: MissionInput = {}, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const Enrollment = Mission.otherModel('Enrollment');
      const Application = Mission.otherModel('Application');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is rescheduling mission=${chalkString(missionSid)}`
      );
      const mission = await Mission.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, status: 1, isClosed: 1, provider: 1, dateSlots: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {_id: missionId, dateSlots: prevDateSlots, isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }

      const {dateSlots: nextDateSlots} = missionUpdate;

      // Check that we should actually reschedule
      if (!nextDateSlots || JSON.stringify(nextDateSlots) === JSON.stringify(prevDateSlots)) {
        throw createError(400, 'Mission does not need a reschedule');
      }

      // Grab related enrollments/applications
      const enrollments = await Enrollment.find({mission: missionId}, {projection: {}});
      const applications = await Application.find({mission: missionId}, {projection: {}});
      const applicationSids = applications.map((application) => application._sid);

      // First process with the update
      // @TODO transaction
      await Mission.updateOne({_id: missionId}, {$set: missionUpdate});

      if (enrollments.length) {
        // Drop enrollments
        log.info(
          `${chalkNumber(
            enrollments.length
          )} enrollment(s) have been rescheduled and dropped along mission=${chalkString(missionSid)}`
        );
        await Enrollment.deleteMany({mission: missionId});
        // Revert applications to a scheduled status and re-open
        const {result: updateResult} = await Application.updateMany(
          {mission: missionId, status: 'confirmed'},
          {$set: {workerStatus: 'applying', status: 'scheduled', isClosed: false}}
        );
        log.info(
          `${chalkNumber(updateResult.nModified)} application(s) have been rescheduled along mission=${chalkString(
            missionSid
          )}`
        );
        // Notify workers about the reschedule
        await applicationSids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, sid: string) => {
          const soFar = await promiseSoFar;
          soFar[sid] = await notificationsQueue.add('notifyWorkerAboutRescheduledMission', {applicationSid: sid});
          return soFar;
        }, Promise.resolve({}));
      }

      return {ok: 1, n: 1};
    }
  });

  // Cascade deletion to applications & providers
  model.pre('delete', async (filter: FilterQuery<TSchema>, options: CommonOptions, operation: OperationMap) => {
    const docs = await model.find(filter, {projection: {_id: 1, _sid: 1, status: 1, provider: 1}});
    const ids: Array<ObjectId> = docs.map((doc) => doc._id);
    const Application = model.otherModel('Application') as Model<ApplicationSchema>;
    const Enrollment = model.otherModel('Enrollment') as Model<EnrollmentSchema>;
    const Timesheet = model.otherModel('Timesheet') as Model<TimesheetSchema>;
    // Cascade deletion to children models
    await ids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, id: string) => {
      const soFar = await promiseSoFar;
      const {result: applications} = await Application.deleteMany({mission: id});
      const {result: enrollments} = await Enrollment.deleteMany({mission: id});
      const {result: timesheets} = await Timesheet.deleteMany({mission: id});
      soFar[id] = {applications, enrollments, timesheets};
      return soFar;
    }, Promise.resolve({}));
    // Cascade deletion to providers
    await docs.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, doc: TSchema) => {
      const soFar = await promiseSoFar;
      if (doc.provider === 'ivalis') {
        if (doc.status === 'scheduled') {
          // isScheduled?
          const {_sid: missionSid} = doc;
          await ivalisOrdersQueue.add('unscheduleMissionFromIvalisOrder', {missionSid});
        }
      }
      return soFar;
    }, Promise.resolve({}));
  });
}
