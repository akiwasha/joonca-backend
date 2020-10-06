import type {Application, Mission, User} from '@joonca/typings';
import {Model, Populated} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';

export const missionApplicationBehavior = (model: Model<Mission>): void => {
  const missionModel = model;
  const applicationModel = model.otherModel<Application>('Application');
  model.addStatics({
    createApplication: async (missionSid: string, user: Populated<User>) => {
      assert(missionSid, 'Missing required `missionSid`');
      assert(user.worker && user.worker._id, 'Missing required `user.worker._id`');
      const {_id: userId, username} = user;
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is applying to mission=${chalkString(missionSid)}`
      );
      const mission = await missionModel.findOne(
        {_sid: missionSid},
        {projection: {_id: 1, position: 1, organization: 1, isClosed: 1}}
      );
      if (!mission) {
        throw createError(404);
      }
      const {_id: missionId, position, organization, isClosed} = mission;
      if (isClosed) {
        throw createError(400, 'Mission is closed');
      }
      const {ops} = await applicationModel.insertOne({
        mission: missionId!,
        position,
        organization,
        worker: workerId,
        user: userId
      });
      const application = ops[0];
      return {ok: 1, application: application._sid};
    }
  });
};
