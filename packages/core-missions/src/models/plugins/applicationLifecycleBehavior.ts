import {notificationsQueue} from '@joonca/bridge-notifications';
import log, {chalkString} from 'src/utils/logger';
import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
// import {ObjectId} from 'mongodb';
import assert from 'assert';
import createError from 'http-errors';
import {ObjectId} from 'mongodb';

import {createUTCDate} from 'src/utils/date';

import {MissionSchema} from '../mission';
import {ApplicationSchema} from '../application';

const MISSION_QUERY_PROJECTION = {
  _id: 1,
  _sid: 1,
  headCount: 1,
  position: 1,
  organization: 1,
  enrollmentDeadline: 1,
  status: 1,
  startsAt: 1,
  endsAt: 1,
  isClosed: 1,
  provider: 1,
  providerId: 1
};

export default function applicationLifecycleBehavior(model: Model) {
  const Application = model;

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

  const validateApplication = (application: object): void => {
    // Missing?
    if (!application) {
      throw createError(404, 'Application not found');
    }
    // Closed?
    const {isClosed} = application;
    if (isClosed) {
      throw createError(412, 'Application is closed');
    }
  };

  const checkMissionBySid = async (missionSid: string, {checkEnrollmentDate = false} = {}) => {
    const Mission = Application.otherModel('Mission');
    const mission = await Mission.findOne({_sid: missionSid}, {projection: MISSION_QUERY_PROJECTION});
    validateMission(mission, {checkEnrollmentDate});
    return mission;
  };

  const checkApplicationBySid = async (applicationSid: string): Promise<ApplicationSchema> => {
    const application = await Application.findOne(
      {_sid: applicationSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    // Check if not missing nor closed
    validateApplication(application);
    // Check if not missing nor closed nor deadline passed
    validateMission(application.mission);
    return application;
  };

  const setWorkerStatus = async (
    query: {_id: ObjectId},
    status: string,
    extraUpdate: Partial<ApplicationSchema> = {}
  ) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await Application.updateOne(
      query,
      {
        $set: {workerStatus: status, workerStatusDate: date, ...extraUpdate}
      },
      {returnOriginal: false}
    );
  };

  const setClientStatus = async (query: {_id: ObjectId}, status: string, userId: ObjectId) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await Application.updateOne(
      query,
      {
        $set: {clientStatus: status, clientStatusDate: date, updatedBy: userId}
      },
      {returnOriginal: false}
    );
  };

  model.addStatics({
    // @NOTE A worker is posting a new application for a mission
    workerApply: async (missionSid: string, user: {[s: string]: any}) => {
      assert(missionSid, 'Missing required `missionSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is applying to mission=${chalkString(missionSid)}`
      );
      const {_id: missionId, position, organization} = await checkMissionBySid(missionSid);
      const date = new Date();
      // @TODO handle errors gracefully
      const Worker = model.otherModel('Worker');
      // Check if able to apply
      await Worker.checkIfAllowedToApply(workerId);

      const {ops} = await Application.insertOne({
        mission: missionId,
        position,
        organization,
        worker: workerId,
        statusHistory: [{status: 'applying', role: 'worker', date}],
        workerStatusDate: date,
        workerStatus: 'applying',
        clientStatusDate: date,
        clientStatus: 'pending',
        user: userId
      });
      const application = ops[0];
      await notificationsQueue.add('notifyClientAboutNewApplication', {applicationSid: application._sid});
      return {ok: 1, application: application._sid};
    },
    // @NOTE A worker is cancelling an existing application for a mission
    workerCancel: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is cancelling application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await checkApplicationBySid(applicationSid);
      const {_id: applicationId, clientStatus, workerStatus} = application;
      // Check required statuses
      if (!['applying', 'confirmed'].includes(workerStatus)) {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      // Perform operation
      // @NOTE auto-terminate application client-side
      const date = new Date();
      const {result} = await Application.updateOne(
        {_id: applicationId, clientStatus, workerStatus},
        {
          $set: {
            workerStatus: 'withdrawn',
            workerStatusDate: date,
            clientStatus: 'terminated',
            clientStatusDate: date,
            updatedBy: userId
          }
        },
        {returnOriginal: false}
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has cancelled its application=${chalkString(applicationSid)}`
      );
      await notificationsQueue.add('notifyClientAboutCancelledApplication', {applicationSid: application._sid});
      return {ok: 1, n: 1};
    },
    // @NOTE A worker is confirming an accepted application for a mission
    workerConfirm: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is confirming application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await checkApplicationBySid(applicationSid);
      const {_id: applicationId, clientStatus, workerStatus} = application;
      // Check required statuses
      if (!['scheduled'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      if (workerStatus === 'confirmed') {
        throw createError(412, `Already workerStatus="${workerStatus}"`);
      }

      // Create actual enrollment
      // @NOTE This step can fail in case of conflicting enrollment (hence the order)
      const {mission, position, organization} = application;
      const {_id: missionId, _sid: missionSid} = mission;
      const Enrollment = Application.otherModel('Enrollment');
      const {ops} = await Enrollment.insertOne({
        application: applicationId,
        mission: missionId,
        position,
        organization,
        worker: workerId,
        user: userId
      });
      const enrollment = ops[0];

      // Perform operation
      const {result} = await setWorkerStatus({_id: applicationId, clientStatus, workerStatus}, 'confirmed', {
        updatedBy: userId,
        enrollment: enrollment._id
      });
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has confirmed its application=${chalkString(applicationSid)}`
      );

      // Notify providers
      if (mission.provider === 'ivalis') {
        await ivalisWorkersQueue.add('enrollWorkerToIvalisOrder', {enrollmentSid: enrollment._sid});
      }

      await notificationsQueue.add('notifyClientAboutConfirmedApplication', {applicationSid: application._sid});
      return {ok: 1, n: 1};
    },
    // @NOTE A worker is archiving a closed application for a mission
    workerArchive: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is archiving application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await Application.findOne(
        {_sid: applicationSid},
        {population: {mission: MISSION_QUERY_PROJECTION}}
      );
      const {_id: applicationId, isClosed} = application;
      // Check required statuses
      if (!isClosed) {
        throw createError(412, `Can't archive an open application`);
      }
      // Perform operation
      const {result} = await Application.updateOne(
        {_id: applicationId, isClosed: true},
        {
          $set: {isArchivedByWorker: true}
        },
        {returnOriginal: false}
      );
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has archived its application=${chalkString(applicationSid)}`
      );
      return {ok: 1, n: 1};
    },
    // @NOTE A client is accepting an existing application from a worker
    clientAccept: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is accepting application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await checkApplicationBySid(applicationSid);
      const {_id: applicationId, clientStatus, workerStatus} = application;
      const {_id: missionId, headCount: missionHeadCount, status: missionStatus} = application.mission;
      // Check required statuses
      if (workerStatus !== 'applying') {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      if (!['pending', 'reviewing', 'rejected'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      // Determine next status
      const existingAcceptedApplicationsCount = await Application.countDocuments({
        mission: missionId,
        clientStatus: {$in: ['accepted', 'scheduled']}
      });
      let nextStatus;
      if (existingAcceptedApplicationsCount >= missionHeadCount) {
        nextStatus = 'queued';
      } else {
        nextStatus = missionStatus === 'scheduled' ? 'scheduled' : 'accepted';
      }
      // Perform operation
      const {result} = await setClientStatus({_id: applicationId, clientStatus, workerStatus}, nextStatus, userId);
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) has accepted application=${chalkString(applicationSid)} to status=${chalkString(nextStatus)}`
      );
      if (nextStatus === 'queued') {
        await notificationsQueue.add('notifyWorkerAboutQueuedApplication', {applicationSid: application._sid});
      } else {
        await notificationsQueue.add('notifyWorkerAboutAcceptedApplication', {applicationSid: application._sid});
      }
      return {ok: 1, n: 1};
    },
    // @NOTE A client is rejecting an existing application from a worker
    clientReject: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is rejecting application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await checkApplicationBySid(applicationSid);
      const {_id: applicationId, clientStatus, workerStatus} = application;
      // Check statuts
      if (workerStatus !== 'applying') {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      if (!['pending', 'reviewing', 'accepted'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      const nextStatus = 'rejected';
      // Perform operation
      const {result} = await setClientStatus({_id: applicationId, clientStatus, workerStatus}, nextStatus, userId);
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) has rejected application=${chalkString(applicationSid)}`
      );
      await notificationsQueue.add('notifyWorkerAboutRejectedApplication', {applicationSid: application._sid});
      return {ok: 1, n: 1};
    },
    // Application is terminated due to being unscheduled and past
    terminate: async (applicationSid: string, user: {[s: string]: any}) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is terminating application=${chalkString(applicationSid)}`
      );
      // @TODO Use session?
      const application = await Application.findOne(
        {_sid: applicationSid},
        {projection: {_id: 1, status: 1, isClosed: 1}}
      );
      if (!application) {
        throw createError(404);
      }
      const {isClosed} = application;
      if (isClosed) {
        throw createError(400, 'Application is already closed');
      }
      const nextStatus = 'terminated';
      // First let's terminate the mission.
      const {value: updatedValue} = await Application.findOneAndUpdate(
        {_sid: applicationSid, isClosed: false},
        {$set: {clientStatus: nextStatus, updatedBy: userId}},
        {projection: {_id: 1, statusHistory: 1}, returnOriginal: false}
      );
      if (!updatedValue) {
        throw createError(422);
      }
      log.info(`application=${chalkString(applicationSid)} has been terminated`);
      // Notify worker
      // @NOTE drop for now
      // await notificationsQueue.add('notifyWorkerAboutTerminatedApplicaiton', {applicationSid});

      return {ok: 1, n: 1};
    }
  });
}
