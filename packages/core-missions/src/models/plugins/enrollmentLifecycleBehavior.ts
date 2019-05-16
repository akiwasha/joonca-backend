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

export default function applicationLifecycleBehavior(model: Model) {
  const Enrollment = model;

  const validateMission = (mission: MissionSchema, {checkEnrollmentDate = false} = {}): void => {
    // Missing?
    if (!mission) {
      throw createError(404, 'Mission not found');
    }
    // Closed?
    const {isClosed} = mission;
    if (isClosed) {
      throw createError(400, 'Mission is closed');
    }
    // Deadline?
    const {enrollmentDeadline} = mission;
    const currentDate = createUTCDate();
    if (currentDate.getTime() > enrollmentDeadline.getTime()) {
      throw createError(400, 'Enrollment deadline passed');
    }
  };

  const validateEnrollment = (enrollment: EnrollmentSchema): void => {
    // Missing?
    if (!enrollment) {
      throw createError(404, 'Application not found');
    }
    // Closed?
    const {isClosed} = enrollment;
    if (isClosed) {
      throw createError(400, 'Application is terminated');
    }
  };

  const checkMissionBySid = async (missionSid: string, {checkEnrollmentDate = false} = {}) => {
    const Mission = Enrollment.otherModel('Mission');
    const mission = await Mission.findOne({_sid: missionSid}, {projection: MISSION_QUERY_PROJECTION});
    validateMission(mission, {checkEnrollmentDate});
    return mission;
  };

  const checkEnrollmentBySid = async (enrollmentSid: string) => {
    const enrollment = await Enrollment.findOne(
      {_sid: enrollmentSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    validateEnrollment(enrollment);
    validateMission(enrollment.mission);
    return enrollment;
  };

  model.addStatics({
    // @NOTE A worker is cancelling an existing enrollment for a mission
    workerAbort: async (enrollmentSid: string, user: {[s: string]: any}) => {
      assert(enrollmentSid, 'Missing required `enrollmentSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is aborting enrollment=${chalkString(enrollmentSid)}`
      );
      // Fetch and check enrollment
      const enrollment = await checkEnrollmentBySid(enrollmentSid);
      d({enrollment});
      // const {_id: applicationId, clientStatus, workerStatus} = enrollment;
      // Check required statuses
      // if (!['applying', 'confirmed'].includes(workerStatus)) {
      //   throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      // }
      // const {startsAt: startDate} = application.mission;
      // const nextStatus = getWorkerCancelStatus(workerStatus, startDate);
      // // Perform operation
      // const {result} = await setWorkerStatus({_id: applicationId, clientStatus, workerStatus}, nextStatus, userId);
      // if (!result.n) {
      //   throw createError(412);
      // }
      // log.info(
      //   `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
      //     username
      //   )}) has cancelled its application=${chalkString(enrollmentSid)} with status=${chalkString(nextStatus)}`
      // );
      // await notificationsQueue.add('notifyClientAboutCancelledApplication', {enrollmentSid: application._sid});
      return {ok: 1, n: 1};
    }
  });
}
