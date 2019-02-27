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
      const mission = await Mission.findOne({_sid: missionSid}, {projection: {_id: 1, status: 1, isClosed: 1}});
      if (!mission) {
        throw createError(404);
      }
      const {isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is already closed');
      }

      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isClosed: false},
        {$set: {status: 'terminated', updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }

      await notificationsQueue.add('notifyClientAboutTerminatedMission', {missionSid});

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
      const mission = await Mission.findOne({_sid: missionSid}, {projection: {_id: 1, status: 1, isClosed: 1}});
      if (!mission) {
        throw createError(404);
      }
      const {isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }

      // @TODO check for fullfillment

      // First let's schedule the mission.
      // @TODO Use session?
      const {value: updatedValue} = await Mission.findOneAndUpdate(
        {_sid: missionSid, isClosed: false},
        {$set: {status: 'scheduled', updatedBy: user._id}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }

      const Application = Mission.otherModel('Application');
      const {_id: missionId} = mission;
      // First list missions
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

  // React to status updates
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.status) {
      const {status, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      update.$push.statusHistory = {status, date: new Date(), user: updatedBy};
      switch (status) {
        case 'terminated': {
          Object.assign(update.$set, {isDraft: false, isPublished: false, isClosed: true, isScheduled: false});
          return;
        }
        case 'scheduled': {
          Object.assign(update.$set, {isDraft: false, isPublished: false, isClosed: false, isScheduled: true});
          return;
        }
        default:
          break;
      }
    }
  });
}
