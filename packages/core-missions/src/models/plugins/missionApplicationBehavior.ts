import createError from 'http-errors';
import {ObjectId} from 'mongodb';
import assert from 'assert';
import {pick} from 'lodash';

export default function missionApplicationBehavior(model: Model) {
  const Mission = model;
  model.addStatics({
    createApplication: async (missionSid: string, workerId: ObjectId) => {
      assert(missionSid, 'Missing required `missionSid`');
      const mission = await Mission.findOne(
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
      const Application = model.otherModel('Application');
      const {ops} = await Application.insertOne({mission: missionId, position, organization, worker: workerId});
      const application = ops[0];
      return {ok: 1, application: application._sid};
    }
  });
}
