import {ordersQueue as ivalisOrdersQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import type {
  Application,
  DateLike,
  Enrollment,
  Mission,
  MissionDateSlot,
  Position,
  Timesheet,
  User
} from '@joonca/typings';
import log, {chalkJson, chalkNumber, chalkString} from '@joonca/utils-logger';
import {Model, ObjectId, Populated, Vacated, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {omit, pick} from 'lodash';
import designationLabelMap from 'src/assets/designationLabelMap.json';
import designationProfessionMap from 'src/assets/designationProfessionMap.json';

const MISSION_CREATE_VALID_FIELDS = [
  'educationLevel',
  'experienceLevel',
  'hasFlexibleHours',
  'hasMultipleDates',
  'headCount',
  'internalDetails',
  'internalReference',
  'internalTitle',
  'languageLevels',
  'meetingTimeMinutes',
  'place',
  'placeDetails',
  'placePrivacy',
  'positionDetails',
  'privateDetails',
  'publicDetails',
  'salary',
  'salaryType',
  'scheduleDetails',
  'supportEmail',
  'supportPhoneNumber'
];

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
      // ofVariableDuration: hasFlexibleHours,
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
        // ofVariableDuration: hasFlexibleHours,
        // estimatedDriftHours: 0
      }))
    );
  }, []);
};

export const missionLifecycleBehavior = (model: Model<Mission>): void => {
  const missionModel = model;
  const applicationModel = missionModel.otherModel<Application>('Application');
  const enrollmentModel = missionModel.otherModel<Enrollment>('Enrollment');
  const timesheetModel = missionModel.otherModel<Timesheet>('Timesheet');
  const positionModel = missionModel.otherModel<Position>('Position');

  const getPositionIdForDesignation = async (designation: string, userId: ObjectId): Promise<ObjectId> => {
    const position = await positionModel.findOne({designation}, {projection: {_id: 1}});
    if (position) {
      return position._id;
    }
    const name = designationLabelMap[designation as keyof typeof designationLabelMap];
    const profession = designationProfessionMap[designation as keyof typeof designationProfessionMap];
    if (!name || !profession) {
      throw createError(400);
    }
    const {insertedId} = await positionModel.insertOne({
      name,
      designation,
      profession,
      category: profession.slice(0, 3),
      createdBy: userId
    });
    return insertedId;
  };

  model.addStatics({
    clientCreate: async (missionInput: MissionCreateInput, user: Populated<User>) => {
      const {_id: userId, username} = user;
      assert(user.client, 'Missing required `user.client`');
      const {_id: clientId, organization: organizationId} = user.client;
      if (!missionInput) {
        throw createError(400, 'Empty body');
      }
      log.info(
        `Client with id=${chalkString(clientId)} (user.username=${chalkString(
          username
        )}) is creating mission=${chalkJson(missionInput)}`
      );
      const {designation} = missionInput;
      if (!designation) {
        throw createError(400, 'Missing required `designation` field');
      }
      const position = await getPositionIdForDesignation(designation, userId);
      const dateSlots = missionInputAsDateSlot(missionInput);
      const validFields: Partial<Mission> = pick(missionInput, MISSION_CREATE_VALID_FIELDS);
      const missionToInsert: Mission = {
        ...validFields,
        position,
        organization: organizationId,
        dateSlots,
        createdBy: userId
      };
      // d({missionToInsert});
      const {ops} = await missionModel.insertOne(missionToInsert);
      return ops[0];
    },
    cancel: async (missionSid: string, user: User) => {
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
      const applicationIds = appplications.map((application) => application._id!);
      // Then update them
      const {result: applicationsUpdateResult} = await applicationModel.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: nextStatus, updatedBy: user._id}}
      );
      log.info(
        `${chalkNumber(
          applicationsUpdateResult.nModified
        )} applications have been cancelled along mission=${chalkString(missionSid)}`
      );

      // Then cancel related enrollments
      // List applications still active
      const enrollments = await enrollmentModel.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      const enrollmentIds = enrollments.map((enrollment) => enrollment._id);
      // Then update them
      const {result: enrollmentsUpdateResult} = await enrollmentModel.updateMany(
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
      if (status !== 'published') {
        throw createError(400, 'Mission must be published to be terminated');
      }
      const nextStatus = 'terminated';
      // First let's terminate the mission.
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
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
      const {_id: missionId} = mission;
      // List applications still active // @NOTE boolean flag?
      const appplications = await applicationModel.find(
        {mission: missionId, isClosed: false},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map((application) => application._id!);
      // const applicationSids = appplications.map((application) => application._sid);
      // Then update them
      const {result: updateResult} = await applicationModel.updateMany(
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
      if (status !== 'scheduled') {
        throw createError(400, 'Mission must be scheduled to be ended');
      }
      const nextStatus = 'ended';
      // First let's end the mission.
      const {value: updatedValue} = await missionModel.findOneAndUpdate(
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
    publish: async (missionSid: string, user: Pick<User, '_id' | 'username'>) => {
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
      if (startsAt! < new Date()) {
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
    schedule: async (missionSid: string, user: Pick<User, '_id' | 'username'>) => {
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
      await missionModel.updateOne({_id: missionId}, {$set: missionUpdate});

      if (enrollments.length) {
        // Drop enrollments
        log.info(
          `${chalkNumber(
            enrollments.length
          )} enrollment(s) have been rescheduled and dropped along mission=${chalkString(missionSid)}`
        );
        await enrollmentModel.deleteMany({mission: missionId});
        // Revert applications to a scheduled status and re-open
        const {result: updateResult} = await applicationModel.updateMany(
          {mission: missionId, status: 'confirmed'},
          {$set: {workerStatus: 'applying', status: 'scheduled', isClosed: false}}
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
    }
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
