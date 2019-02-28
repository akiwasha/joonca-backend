import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import {notificationsQueue} from '@joonca/bridge-notifications';
import createError from 'http-errors';
import assert from 'assert';

export default function missionApplicationBehavior(model: Model) {
  const Mission = model;
  model.addStatics({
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
      const {isClosed, isDraft} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is already closed');
      }
      if (isDraft) {
        throw createError(400, 'Mission is still a draft');
      }
      // First let's terminate the mission.
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isDraft: false, isClosed: false},
        {$set: {status: 'terminated', updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`mission=${chalkString(missionSid)} has been terminated`);
      // Notify client
      await notificationsQueue.add('notifyClientAboutTerminatedMission', {missionSid});

      // Then terminate related applications
      const Application = Mission.otherModel('Application');
      const {_id: missionId} = mission;
      // List applications still active // @NOTE boolean flag?
      const appplications = await Application.find(
        {mission: missionId, clientStatus: {$in: ['pending', 'reviewing', 'accepted']}},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map(application => application._id);
      const applicationSids = appplications.map(application => application._sid);
      // Then update them
      const {result: updateResult} = await Application.updateMany(
        {_id: {$in: applicationIds}},
        {$set: {clientStatus: 'terminated', updatedBy: user._id}}
      );
      log.info(
        `${chalkNumber(updateResult.nModified)} applications have been terminated along mission=${chalkString(
          missionSid
        )}`
      );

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
      const mission = await Mission.findOne({_sid: missionSid}, {projection: {_id: 1, status: 1, isClosed: 1}});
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
      const Application = Mission.otherModel('Application');
      const {_id: missionId} = mission;
      // First list them
      const appplications = await Application.find(
        {mission: missionId, clientStatus: 'accepted'},
        {projection: {_id: 1, _sid: 1}}
      );
      const applicationIds = appplications.map(application => application._id);
      const applicationSids = appplications.map(application => application._sid);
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

      // Notify workers
      await applicationSids.reduce(async (promiseSoFar: Promise<{[s: string]: any}>, sid: string) => {
        const soFar = await promiseSoFar;
        soFar[sid] = await notificationsQueue.add('notifyWorkerAboutScheduledMission', {applicationSid: sid});
        return soFar;
      }, Promise.resolve({}));

      return {ok: 1, n: 1};
    }
  });

  const getVirtualsForStatus = (status: string) => {
    switch (status) {
      case 'draft': {
        return {isDraft: true, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'published': {
        return {isDraft: false, isPublished: true, isClosed: false, isScheduled: false};
      }
      case 'terminated': {
        return {isDraft: false, isPublished: false, isClosed: true, isScheduled: false};
      }
      case 'scheduled': {
        return {isDraft: false, isPublished: false, isClosed: false, isScheduled: true};
      }
      case 'started': {
        return {isDraft: false, isPublished: false, isClosed: false, isScheduled: false};
      }
      default:
        throw createError(501);
    }
  };

  // React to status
  model.pre('insert', async <T>(doc: T) => {
    const {status = 'draft'} = doc;
    Object.assign(doc, getVirtualsForStatus(status));
  });

  // React to status updates
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.status) {
      const {status, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      update.$push.statusHistory = {status, date: new Date(), user: updatedBy};
      Object.assign(update.$set, getVirtualsForStatus(status));
    }
  });
}
