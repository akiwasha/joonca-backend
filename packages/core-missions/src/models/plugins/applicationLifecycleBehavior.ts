import log, {chalkString} from '@joonca/utils-logger';
import createError from 'http-errors';
import {notificationsQueue} from '@joonca/bridge-notifications';
// import {ObjectId} from 'mongodb';
import assert from 'assert';

const MISSION_QUERY_PROJECTION = {_id: 1, _sid: 1, position: 1, organization: 1, enrollmentDeadline: 1, isClosed: 1};

export default function applicationLifecycleBehavior(model: Model) {
  const Application = model;

  const validateMission = (mission: object): void => {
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
    if (enrollmentDeadline) {
      d({enrollmentDeadline});
    }
  };

  const validateApplication = (application: object): void => {
    // Missing?
    if (!application) {
      throw createError(404, 'Application not found');
    }
    // Terminated?
    const {isTerminated} = application;
    if (isTerminated) {
      throw createError(400, 'Application is terminated');
    }
  };

  const checkMissionBySid = async (missionSid: string) => {
    const Mission = Application.otherModel('Mission');
    const mission = await Mission.findOne({_sid: missionSid}, {projection: MISSION_QUERY_PROJECTION});
    validateMission(mission);
    return mission;
  };

  const checkApplicationBySid = async (applicationSid: string) => {
    const application = await Application.findOne(
      {_sid: applicationSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    validateApplication(application);
    validateMission(application.mission);
    return application;
  };

  const setWorkerStatus = async (query: object, status: string) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await Application.updateOne(
      query,
      {
        $set: {workerStatus: status, workerStatusDate: date},
        $push: {
          statusHistory: {
            status,
            role: 'worker',
            date
          }
        }
      },
      {returnOriginal: false}
    );
  };

  const setClientStatus = async (query: object, status: string) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await Application.updateOne(
      query,
      {
        $set: {clientStatus: status, clientStatusDate: date},
        $push: {
          statusHistory: {
            status,
            role: 'client',
            date
          }
        }
      },
      {returnOriginal: false}
    );
  };

  const getWorkerCancelStatus = (clientStatus: string, startDate: Date) => {
    const date = new Date();
    switch (clientStatus) {
      case 'pending':
      case 'reviewing':
        return 'withdrawn';
      case 'accepted': {
        const hoursLeft = (startDate.getTime() - date.getTime()) / 36e5;
        return hoursLeft < 24 ? 'deserted' : 'aborted';
      }
      default:
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
    }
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
      const {startDate} = application.mission;
      const nextStatus = getWorkerCancelStatus(clientStatus, startDate);
      // Perform operation
      const {result} = await setWorkerStatus({_id: applicationId, clientStatus, workerStatus}, nextStatus);
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) has cancelled its application=${chalkString(applicationSid)} to=${chalkString(nextStatus)}`
      );
      await notificationsQueue.add('notifyClientAboutCancelledApplication', {applicationSid: application._sid});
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
      // Check required statuses
      if (workerStatus !== 'applying') {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      if (!['pending', 'reviewing'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      const nextStatus = 'accepted';
      // Perform operation
      const {result} = await setClientStatus({_id: applicationId, clientStatus, workerStatus}, nextStatus);
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) has accepted application=${chalkString(applicationSid)}`
      );
      await notificationsQueue.add('notifyWorkerAboutAcceptedApplication', {applicationSid: application._sid});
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
      if (!['pending', 'reviewing'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      const nextStatus = 'rejected';
      // Perform operation
      const {result} = await setClientStatus({_id: applicationId, clientStatus, workerStatus}, nextStatus);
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
    }
  });

  // React to status updates
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    // clientStatus
    if (update.$set && update.$set.clientStatus) {
      const {clientStatus, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      update.$push.statusHistory = {status: clientStatus, role: 'client', date: new Date(), user: updatedBy};
      //   switch (clientStatus) {
      //     case 'terminated': {
      //       Object.assign(update.$set, {isDraft: false, isPublished: false, isClosed: true, isScheduled: false});
      //       return;
      //     }
      //     case 'scheduled': {
      //       Object.assign(update.$set, {isDraft: false, isPublished: false, isClosed: false, isScheduled: true});
      //       return;
      //     }
      //     default:
      //       break;
      //   }
    }
    // workerStatus
    if (update.$set && update.$set.workerStatus) {
      const {workerStatus, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      update.$push.statusHistory = {status: workerStatus, role: 'worker', date: new Date(), user: updatedBy};
      //   switch (clientStatus) {
      //     case 'terminated': {
      //       Object.assign(update.$set, {isDraft: false, isPublished: false, isClosed: true, isScheduled: false});
      //       return;
      //     }
      //     case 'scheduled': {
      //       Object.assign(update.$set, {isDraft: false, isPublished: false, isClosed: false, isScheduled: true});
      //       return;
      //     }
      //     default:
      //       break;
      //   }
    }
  });
}
