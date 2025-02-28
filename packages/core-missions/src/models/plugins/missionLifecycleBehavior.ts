import {ordersQueue as ivalisOrdersQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {JOONCA_USER_ID} from '@joonca/core-auth';
import type {
  Application,
  Client,
  DateLike,
  Enrollment,
  Mission,
  MissionDateSlot,
  Timesheet,
  User,
  Worker
} from '@joonca/typings';
import log, {chalkNumber, chalkString} from '@joonca/utils-logger';
import {FilterQuery, Model, ObjectId, Vacated, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {CLIENT_DEFAULT_DEADLINE_WINDOW} from '.';
import {MISSION_CREATE_VALID_KEYS} from 'src/routers/plugins/clientMissionPlugin';
import {omit} from 'lodash';
import {calculateDateSlotsDetails} from 'src/utils/dateSlots';

type MissionCreateInput = Vacated<Mission> & {
  designation: string;
  date: string;
  dates: [string, string];
  hours: [string, string][];
  weekDays: number[];
};

export const getDatesForWeekDays = (dates: [DateLike, DateLike], weekDays: number[]): Date[] => {
  assert(dates && Array.isArray(dates) && dates.length === 2, 'Invalid `dates`');
  const from = new Date(dates[0]);
  const until = new Date(dates[1]);
  const exactDates = [];
  for (let i = from.getTime(); i <= until.getTime(); i += 864e5) {
    const date = new Date(i);
    if (weekDays && weekDays.length > 1) {
      if (weekDays.includes(date.getDay())) {
        exactDates.push(date);
      }
    } else {
      exactDates.push(date);
    }
  }
  return exactDates;
};

export const missionInputAsDateSlot = ({
  hasMultipleDates,
  dates,
  date,
  // hasFlexibleHours,
  hours,
  weekDays
}: MissionCreateInput): MissionDateSlot[] => {
  if (!hasMultipleDates) {
    assert(date);
    return hours.map<MissionDateSlot>((hoursSlot) => ({
      startDate: new Date(date),
      endDate: new Date(date),
      startTime: new Date(hoursSlot[0]),
      endTime: new Date(hoursSlot[1])
      // estimatedDriftHours: 0
    }));
  }
  assert(dates);
  const exactDates = getDatesForWeekDays(dates, weekDays);
  return exactDates.reduce<MissionDateSlot[]>((soFar, date) => {
    return soFar.concat(
      hours.map<MissionDateSlot>((hoursSlot) => ({
        startDate: new Date(date),
        endDate: new Date(date),
        startTime: new Date(hoursSlot[0]),
        endTime: new Date(hoursSlot[1])
        // estimatedDriftHours: 0
      }))
    );
  }, []);
};

export const missionLifecycleBehavior = (model: Model<Mission>): void => {
  const missionModel = model;
  const workerModel = missionModel.otherModel<Worker>('Worker');
  const applicationModel = missionModel.otherModel<Application>('Application');
  const enrollmentModel = missionModel.otherModel<Enrollment>('Enrollment');
  const timesheetModel = missionModel.otherModel<Timesheet>('Timesheet');
  const clientModel = missionModel.otherModel<Client>('Client');

  model.addStatics({
    sanitize: async (missionSid: string, user: User) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is cancelling mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne({_sid: missionSid});
      if (!mission) {
        throw createError(404);
      }
      const details = calculateDateSlotsDetails(mission?.dateSlots);
      if (!mission.estimatedDriftHours) {
        d(mission.estimatedDriftHours);
      }

      const {result} = await missionModel.updateById(mission._id, {$set: details});
    },
    cancel: async (missionSid: string, user: User, extraFilter: FilterQuery<Mission> = {}) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is cancelling mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne(
        {_sid: missionSid, ...extraFilter},
        {projection: {_id: 1, status: 1, isDraft: 1, isIncompleteDraft: 1, isClosed: 1, provider: 1, startsAt: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {_id: missionId, isClosed, isDraft, isIncompleteDraft, startsAt, provider} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is already closed');
      }
      if ((isDraft || isIncompleteDraft) && provider === 'joonca') {
        throw createError(400, 'Mission is still a draft');
      }

      const nextStatus = 'cancelled';
      const wasLateCancelled = startsAt!.getTime() < new Date().getTime() - 864e5;
      // First let's cancel the mission.
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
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
      // List applications still active
      const appplications = await applicationModel.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      // Then update them
      const applicationsUpdateResults = await appplications.reduce<Promise<{_id: ObjectId; result: unknown}[]>>(
        async (promiseSoFar, {_id, _sid}) => {
          const soFar = await promiseSoFar;
          const {result} = await applicationModel.updateById(_id, {
            $set: {clientStatus: nextStatus, updatedBy: user._id}
          });
          await notificationsQueue.add('notifyWorkerAboutCancelledMission', {applicationSid: _sid});
          soFar.push({_id, result});
          return soFar;
        },
        Promise.resolve([])
      );
      // const applicationIds = appplications.map((application) => application._id!);
      // const {result: applicationsUpdateResult} = await applicationModel.updateMany(
      //   {_id: {$in: applicationIds}},
      //   {$set: {clientStatus: nextStatus, updatedBy: user._id}}
      // );
      log.info(
        `${chalkNumber(applicationsUpdateResults.length)} applications have been cancelled along mission=${chalkString(
          missionSid
        )}`
      );

      // Then cancel related enrollments
      // List applications still active
      const enrollments = await enrollmentModel.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      // Then update them
      const enrollmentUpdateResults = await enrollments.reduce<Promise<{_id: ObjectId; result: unknown}[]>>(
        async (promiseSoFar, {_id, _sid}) => {
          const soFar = await promiseSoFar;
          // @ts-expect-error $addToSet
          const {result} = await enrollmentModel.updateById(_id, {
            $set: {status: nextStatus, updatedBy: user._id},
            ...(wasLateCancelled ? {$addToSet: {blames: 'wasLateCancelled'}} : {})
          });
          await notificationsQueue.add('notifyEnrolledWorkerAboutCancelledMission', {enrollmentSid: _sid});
          soFar.push({_id, result});
          return soFar;
        },
        Promise.resolve([])
      );
      // const enrollmentIds = enrollments.map((enrollment) => enrollment._id);
      // const {result: enrollmentsUpdateResult} = await enrollmentModel.updateMany(
      //   {_id: {$in: enrollmentIds}},
      //   {
      //     $set: {status: nextStatus, updatedBy: user._id},
      //     ...(wasLateCancelled ? {$addToSet: {blames: 'wasLateCancelled'}} : {})
      //   }
      // );
      log.info(
        `${chalkNumber(enrollmentUpdateResults.length)} enrollments have been cancelled along mission=${chalkString(
          missionSid
        )}`
      );

      // Finally push confirmation to client
      await notificationsQueue.add('notifyClientAboutCancelledMission', {missionSid});

      return {ok: 1, n: 1};
    },
    // Mission is terminated due to being unscheduled and past
    terminate: async (missionSid: string, user: Pick<User, '_id' | 'username'>) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is terminating mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne(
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
      if (!['published', 'scheduled', 'started', 'elapsed'].includes(status!)) {
        throw createError(400, 'Mission must be published/scheduled to be terminated');
      }
      const missionEnrollments = await enrollmentModel.findMany(
        {mission: mission._id},
        {projection: {_id: 1, status: 1, isClosed: 1}}
      );
      if (missionEnrollments.length) {
        console.dir({missionEnrollments});
        throw createError(400, 'Mission must not have open enrollments to be terminated');
      }
      const nextStatus = 'terminated';
      // First let's terminate the mission.
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
        {_sid: missionSid, isDraft, isClosed, status},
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
      const {_id: missionId} = mission;
      // List applications still active
      const applications = await applicationModel.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationUpdates = [];
      for (const application of applications) {
        const {value: updatedValue} = await applicationModel.findOneAndUpdate(
          {_id: application._id},
          {$set: {clientStatus: nextStatus, updatedBy: user._id}},
          {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
        );
        applicationUpdates.push(updatedValue);
      }
      // const applicationIds = appplications.map((application) => application._id!);
      // const applicationSids = appplications.map((application) => application._sid);
      // Then update them
      // const {result: updateResult} = await applicationModel.updateMany(
      //   {_id: {$in: applicationIds}},
      //   {$set: {clientStatus: nextStatus, updatedBy: user._id}}
      // );
      log.info(
        `${chalkNumber(applicationUpdates.length)} applications have been terminated along mission=${chalkString(
          missionSid
        )}`
      );

      return {ok: 1, n: 1};
    },
    // Mission is closed due to being ended sucessfully
    end: async (missionSid: string, user: Pick<User, '_id' | 'username'>) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(username)}) is ending mission=${chalkString(
          missionSid
        )}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne(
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
      if (!['scheduled', 'started', 'elapsed'].includes(status!)) {
        throw createError(400, 'Mission must be scheduled to be ended');
      }
      const nextStatus = 'ended';
      // First let's end the mission.
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
        {_sid: missionSid, isClosed: false, status: mission.status},
        {$set: {status: nextStatus, updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been ended`);
      // Notify client
      // @NOTE client is performing the action already (post ivalis) so no need to spam
      // await notificationsQueue.add('notifyClientAboutEndedMission', {missionSid});

      // Then terminate any non-closed applications
      const appplications = await applicationModel.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id);
      const {result: updateResult} = await applicationModel.updateMany(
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
      // const Enrollment = missionModel.otherModel('Enrollment') as Model<EnrollmentSchema>;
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
    publish: async (
      missionSid: string,
      user: Pick<User, '_id' | 'username'>,
      extraFilter: FilterQuery<Mission> = {}
    ) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is publishing mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne(
        {_sid: missionSid, ...extraFilter},
        {projection: {_id: 1, status: 1, isClosed: 1, isIncompleteDraft: 1, isPublished: 1, provider: 1, startsAt: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {isClosed, isPublished, isIncompleteDraft} = mission;
      if (isIncompleteDraft) {
        throw createError(400, "Required fields are missing in mission's draft");
      }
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
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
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
    schedule: async (
      missionSid: string,
      user: Pick<User, '_id' | 'username'>,
      extraFilter: FilterQuery<Mission> = {}
    ) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is scheduling mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne(
        {_sid: missionSid, ...extraFilter},
        {projection: {_id: 1, status: 1, isClosed: 1, provider: 1, startsAt: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }
      const {startsAt} = mission;
      if (startsAt < new Date()) {
        throw createError(400, 'Mission startDate is in the past');
      }

      // First let's schedule the mission.
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
        {_sid: missionSid, isClosed: false},
        {$set: {status: 'scheduled', updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been scheduled`);

      // Then schedule related applications
      const {_id: missionId} = mission;
      // First list them
      const appplications = await applicationModel.find<WithId<Application[]>>(
        {mission: missionId, clientStatus: 'accepted'},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id!);
      // @ts-expect-error wtf:_sid?
      const applicationSids = appplications.map((application) => application._sid!);
      // Then update them
      const {result: updateResult} = await applicationModel.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: 'scheduled', status: 'scheduled', updatedBy: user._id}}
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
      await applicationSids.reduce<Promise<Record<string, unknown>>>(async (promiseSoFar, sid) => {
        const soFar = await promiseSoFar;
        soFar[sid] = await notificationsQueue.add('notifyWorkerAboutScheduledMission', {applicationSid: sid});
        return soFar;
      }, Promise.resolve({}));

      return {ok: 1, n: 1};
    },
    reschedule: async (
      missionSid: string,
      missionUpdate: Partial<Mission> = {},
      user: Pick<User, '_id' | 'username'>
    ) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is rescheduling mission=${chalkString(missionSid)}`
      );
      const mission = await missionModel.findOne(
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
      const enrollments = await enrollmentModel.find({mission: missionId}, {projection: {}});
      const applications = await applicationModel.find({mission: missionId}, {projection: {}});
      const applicationSids = applications.map((application) => application._sid!);

      // First process with the update
      // @TODO transaction
      await missionModel.findOneAndUpdate({_id: missionId}, {$set: {...missionUpdate, updatedBy: JOONCA_USER_ID}});

      if (enrollments.length) {
        // Drop enrollments
        log.info(
          `${chalkNumber(
            enrollments.length
          )} enrollment(s) have been rescheduled and dropped along mission=${chalkString(missionSid)}`
        );
        await enrollmentModel.deleteMany({mission: missionId});
        // Extend current deadline
        const clientStatusDeadline = new Date(Date.now() + CLIENT_DEFAULT_DEADLINE_WINDOW);
        // Revert applications to a scheduled status and re-open
        const date = new Date();
        const {result: updateResult} = await applicationModel.updateMany(
          {mission: missionId, status: 'confirmed'},
          {
            $set: {
              clientStatus: 'scheduled',
              workerStatus: 'applying',
              status: 'scheduled',
              statusDate: date,
              statusRole: 'client',
              clientStatusDeadline,
              isClosed: false,
              updatedBy: JOONCA_USER_ID
            },
            $push: {statusHistory: {status: 'scheduled', role: 'client', date, user: JOONCA_USER_ID}},
            $unset: {enrollment: 1}
          }
        );
        log.info(
          `${chalkNumber(updateResult.nModified)} application(s) have been rescheduled along mission=${chalkString(
            missionSid
          )}`
        );
        // Notify workers about the reschedule
        await applicationSids.reduce<Promise<Record<string, unknown>>>(async (promiseSoFar, sid) => {
          const soFar = await promiseSoFar;
          soFar[sid] = await notificationsQueue.add('notifyWorkerAboutRescheduledMission', {applicationSid: sid});
          return soFar;
        }, Promise.resolve({}));
      }

      return {ok: 1, n: 1};
    },
    invite: async (
      missionSid: string,
      workerSid: string,
      user: Pick<User, '_id' | 'username'>,
      extraFilter: FilterQuery<Mission> = {}
    ) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(username)}) is inviting worker=${chalkString(
          workerSid
        )} to mission=${chalkString(missionSid)}`
      );
      // @TODO Use session?
      const mission = await missionModel.findOne(
        {_sid: missionSid, ...extraFilter},
        {
          projection: {
            _id: 1,
            status: 1,
            isClosed: 1,
            isScheduled: 1,
            provider: 1,
            startsAt: 1,
            position: 1,
            organization: 1
          }
        }
      );
      if (!mission) {
        throw createError(404);
      }
      const {isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }
      const {startsAt} = mission;
      if (startsAt < new Date()) {
        throw createError(400, 'Mission startDate is in the past');
      }

      const worker = await workerModel.findOne(
        {_sid: workerSid},
        {projection: {_id: 1}, population: {user: {_id: 1, firstName: 1, lastName: 1}}}
      );
      if (!worker) {
        throw createError(404);
      }

      const date = new Date();
      // Create accepted application from worker
      const {isScheduled} = mission;
      const applicationStatus = isScheduled ? 'scheduled' : 'accepted';

      const {ops} = await applicationModel.insertOne({
        mission: mission._id,
        position: mission.position,
        organization: mission.organization,
        worker: worker._id,
        // statusHistory: [{status: 'accepted', role: 'client', date, user: userId!}],
        workerStatusDate: date,
        workerStatus: 'applying',
        clientStatusDate: date,
        clientStatus: applicationStatus,
        status: applicationStatus,
        statusRole: 'client',
        user: worker.user._id
      } as Application);
      const application = ops[0];

      await notificationsQueue.add('notifyWorkerAboutAcceptedApplication', {applicationSid: application._sid});

      return {ok: 1, application: application._sid};
    },
    duplicate: async (
      missionSid: string,
      user: Pick<User, '_id' | 'username'>,
      extraFilter: FilterQuery<Mission> = {}
    ) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      const canClientCreateMissions = await clientModel.canClientCreateMissions(userId);
      if (!canClientCreateMissions) {
        throw createError(403, "Ce compte n'est pas autorisé à créer des missions");
      }
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is duplicating mission=${chalkString(missionSid)}`
      );

      const baseProjection = MISSION_CREATE_VALID_KEYS.reduce((obj, key) => {
        obj[key] = 1;
        return obj;
      }, {} as Record<string, number>);
      const projection = {...baseProjection, position: 1, organization: 1, customer: 1};
      const mission = await missionModel.findOne(
        {_sid: missionSid, ...extraFilter},
        {
          projection
        }
      );
      if (!mission) {
        throw createError(404);
      }

      const duplicatedMission = {
        ...omit(mission, ['_id', 'dateSlots']),
        createdBy: userId
      } as Mission;
      const {ops} = await missionModel.insertOne(duplicatedMission);

      return {ok: 1, mission: ops[0]._sid};
    }
  });

  // Dequeue applications as headCount grows
  model.post('updateOne', async (_operation, filter, update) => {
    const applicationModel = await model.otherModel<Application>('Application');
    // const result = operation.get('result');
    const {$set} = update;
    if (!$set || !$set.headCount) {
      return;
    }
    const headCount = $set.headCount.valueOf();
    const missions = await model.find(filter, {projection: {_id: 1, _sid: 1, status: 1, isClosed: 1, updatedBy: 1}});
    await missions.reduce<Promise<Record<string, number>>>(
      async (promiseSoFar, {_id, _sid, status, isClosed, updatedBy: missionUpdatedBy}) => {
        const soFar = await promiseSoFar;
        soFar[_sid] = 0;
        if (isClosed) {
          return soFar;
        }
        const applications = await applicationModel.find(
          {mission: _id},
          {
            projection: {
              _sid: 1,
              status: 1,
              statusDate: 1,
              workerStatus: 1,
              workerStatusDate: 1,
              clientStatus: 1,
              clientStatusDate: 1
            },
            sort: {clientStatusDate: 1}
          }
        );
        const activeApplications = applications.filter(
          ({workerStatus, clientStatus}) =>
            clientStatus === 'scheduled' && ['applying', 'confirmed'].includes(workerStatus!)
        );
        const queuedApplications = applications.filter(({clientStatus}) => clientStatus === 'queued');
        const availableCount = headCount - activeApplications.length;
        if (availableCount > 0 && queuedApplications.length > 0) {
          log.info(
            `Following headCount update, ${chalkNumber(
              availableCount
            )}-application(s) can be dequeued for mission=${chalkString(_sid)}`
          );
          const ops = await queuedApplications
            .slice(0, availableCount)
            .reduce<Promise<Record<string, number>>>(async (promiseSoFar, {_sid}) => {
              const soFar = await promiseSoFar;
              log.info(
                `Following headCount update, dequeuing application with _sid=${chalkString(
                  _sid
                )} for mission=${chalkString(_id)}`
              );
              const updatedBy = $set.updatedBy || missionUpdatedBy;
              const {result} = await applicationModel.updateBySid(_sid, {
                $set: {clientStatus: status === 'scheduled' ? 'scheduled' : 'accepted', updatedBy}
              });
              await notificationsQueue.add('notifyWorkerAboutAcceptedApplication', {applicationSid: _sid});
              soFar[_sid] = result.ok;
              return soFar;
            }, Promise.resolve({}));
          soFar[_sid] = Object.keys(ops).length;
        }
        return soFar;
      },
      Promise.resolve({})
    );
  });

  // Cascade deletion to applications & providers
  model.pre('delete', async (_operation, filter) => {
    const docs = await model.find(filter, {projection: {_id: 1, _sid: 1, status: 1, provider: 1}});
    const ids = docs.map((doc) => doc._id!);
    // Cascade deletion to children models
    await ids.reduce(async (promiseSoFar: Promise<Record<string, unknown>>, id) => {
      const soFar = await promiseSoFar;
      const {result: applications} = await applicationModel.deleteMany({mission: id});
      const {result: enrollments} = await enrollmentModel.deleteMany({mission: id});
      const {result: timesheets} = await timesheetModel.deleteMany({mission: id});
      soFar[id.toHexString()] = {applications, enrollments, timesheets};
      return soFar;
    }, Promise.resolve({}));
    // Cascade deletion to providers
    await docs.reduce(async (promiseSoFar: Promise<Record<string, unknown>>, doc) => {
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
};
