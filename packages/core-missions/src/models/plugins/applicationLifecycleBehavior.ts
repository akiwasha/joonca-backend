import {workersQueue as ivalisWorkersQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {
  Application,
  ApplicationClientStatus,
  ApplicationWorkerStatus,
  Enrollment,
  Mission,
  ObjectId,
  User
} from '@joonca/typings';
import {FilterQuery, Model, Populated, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {createUTCDate} from 'src/utils/date';
import log, {chalkString} from 'src/utils/logger';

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

export const applicationLifecycleBehavior = (model: Model<Application>): void => {
  const applicationModel = model;
  const missionModel = applicationModel.otherModel<Mission>('Mission');
  const enrollmentModel = applicationModel.otherModel<Enrollment>('Enrollment');

  const validateMission = (mission: Mission | null, {checkEnrollmentDeadline = true} = {}): void => {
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
    if (checkEnrollmentDeadline) {
      const {enrollmentDeadline} = mission;
      const currentDate = createUTCDate();
      if (enrollmentDeadline && currentDate.getTime() > enrollmentDeadline.getTime()) {
        throw createError(400, 'Enrollment deadline passed');
      }
    }
  };

  const validateApplication = (application: Populated<Application> | null): void => {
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

  const checkMissionBySid = async (missionSid: string, {checkEnrollmentDeadline = true} = {}): Promise<Mission> => {
    const mission = await missionModel.findOne({_sid: missionSid}, {projection: MISSION_QUERY_PROJECTION});
    validateMission(mission, {checkEnrollmentDeadline});
    return mission!;
  };

  const checkApplicationBySid = async (
    applicationSid: string,
    {checkEnrollmentDeadline = true} = {}
  ): Promise<Populated<Application>> => {
    const application = await applicationModel.findOne<Populated<Application>>(
      {_sid: applicationSid},
      {population: {mission: MISSION_QUERY_PROJECTION}}
    );
    // Check if not missing nor closed
    validateApplication(application);
    // Check if not missing nor closed nor deadline passed
    validateMission(application!.mission, {checkEnrollmentDeadline});
    return application!;
  };

  const setWorkerStatus = async (
    query: FilterQuery<Application>,
    status: ApplicationWorkerStatus,
    extraUpdate: Partial<Application> = {}
  ) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await applicationModel.updateOne(query, {
      $set: {workerStatus: status, workerStatusDate: date, ...extraUpdate}
    });
  };

  const setClientStatus = async (query: FilterQuery<Application>, status: string, userId: ObjectId) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await applicationModel.updateOne(query, {
      $set: {clientStatus: status as ApplicationClientStatus, clientStatusDate: date, updatedBy: userId}
    });
  };

  model.addStatics({
    // @NOTE A worker is posting a new application for a mission
    workerApply: async (missionSid: string, user: Populated<User>) => {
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
      // @ts-expect-error requires model declaration merging
      await Worker.checkIfAllowedToApply(workerId, organization);

      const {ops} = await applicationModel.insertOne({
        mission: missionId!,
        position,
        organization,
        worker: workerId!,
        statusHistory: [{status: 'applying', role: 'worker', date, user: userId!}],
        workerStatusDate: date,
        workerStatus: 'applying',
        clientStatusDate: date,
        clientStatus: 'pending',
        user: userId!
      } as Application);
      const application = ops[0];
      await notificationsQueue.add('notifyClientAboutNewApplication', {applicationSid: application._sid});
      return {ok: 1, application: application._sid};
    },
    // @NOTE A worker is cancelling an existing application for a mission
    workerCancel: async (applicationSid: string, user: Populated<User>) => {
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
      if (!['applying', 'confirmed'].includes(workerStatus!)) {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      // Perform operation
      // @NOTE auto-terminate application client-side
      const date = new Date();
      const {result} = await applicationModel.updateOne(
        {_id: applicationId, clientStatus, workerStatus},
        {
          $set: {
            workerStatus: 'withdrawn',
            workerStatusDate: date,
            clientStatus: 'withdrawn',
            clientStatusDate: date,
            updatedBy: userId
          }
        }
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
    workerConfirm: async (applicationSid: string, user: Populated<User>) => {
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
      if (!['scheduled'].includes(clientStatus!)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      if (workerStatus === 'confirmed') {
        throw createError(412, `Already workerStatus="${workerStatus}"`);
      }

      // Create actual enrollment
      // @NOTE This step can fail in case of conflicting enrollment (hence the order)
      const {mission, position, organization} = application;
      const {_id: missionId} = mission;
      const {ops} = await enrollmentModel.insertOne({
        application: applicationId,
        mission: missionId!,
        position,
        organization,
        worker: workerId!,
        user: userId
      });
      const enrollment = ops[0];

      // Perform operation
      const {result} = await setWorkerStatus(
        {_id: applicationId, clientStatus, workerStatus} as FilterQuery<Application>,
        'confirmed',
        {
          updatedBy: userId,
          enrollment: enrollment._id
        }
      );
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
    workerArchive: async (applicationSid: string, user: Populated<User>) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is archiving application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await applicationModel.findOne(
        {_sid: applicationSid},
        {population: {mission: MISSION_QUERY_PROJECTION}}
      );
      if (!application) {
        throw createError(404);
      }
      const {_id: applicationId, isClosed} = application;
      // Check required statuses
      if (!isClosed) {
        throw createError(412, `Can't archive an open application`);
      }
      // Perform operation
      const {result} = await applicationModel.updateOne(
        {_id: applicationId, isClosed: true},
        {
          $set: {isArchivedByWorker: true}
        }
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
    clientAccept: async (applicationSid: string, user: WithId<User>) => {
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
      if (!['pending', 'reviewing', 'rejected'].includes(clientStatus!)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      // Determine next status
      const existingAcceptedApplicationsCount = await applicationModel.countDocuments({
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
    clientReject: async (applicationSid: string, user: WithId<User>) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is rejecting application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await checkApplicationBySid(applicationSid);
      const {_id: applicationId, isClosed, clientStatus, workerStatus} = application;
      // Check required statuses
      if (isClosed) {
        throw createError(412, `Can't reject a closed application`);
      }
      if (workerStatus !== 'applying') {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      if (!['pending', 'reviewing', 'accepted', 'queued', 'scheduled'].includes(clientStatus!)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      const nextStatus = 'rejected';
      // Perform operation
      const {result} = await setClientStatus({_id: applicationId!, clientStatus, workerStatus}, nextStatus, userId);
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
    // @NOTE A scheduled unresponsive application is reverted to "pending" status
    revert: async (applicationSid: string, user: WithId<User>) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is reverting application=${chalkString(applicationSid)}`
      );
      // Fetch and check application
      const application = await applicationModel.findOne(
        {_sid: applicationSid},
        {projection: {_id: 1, _sid: 1, isClosed: 1, clientStatus: 1, workerStatus: 1}}
      );
      if (!application) {
        throw createError(404);
      }
      const {_id: applicationId, isClosed, clientStatus, workerStatus} = application;
      // Check required statuses
      if (isClosed) {
        throw createError(412, `Can't revert a closed application`);
      }
      if (!['applying'].includes(workerStatus!)) {
        throw createError(412, `Unhandled workerStatus="${workerStatus}"`);
      }
      if (!['scheduled'].includes(clientStatus!)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      const nextStatus = 'pending';
      // Perform operation
      const {result} = await setClientStatus({_id: applicationId!, clientStatus, workerStatus}, nextStatus, userId);
      if (!result.n) {
        throw createError(412);
      }
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) has reverted application=${chalkString(applicationSid)}`
      );
      await notificationsQueue.add('notifyWorkerAboutRevertedApplication', {applicationSid: application._sid});
      return {ok: 1, n: 1};
    },
    // Application is terminated due to being unscheduled and past
    terminate: async (applicationSid: string, user: User) => {
      assert(applicationSid, 'Missing required `applicationSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is terminating application=${chalkString(applicationSid)}`
      );
      // @TODO Use session?
      const application = await applicationModel.findOne(
        {_sid: applicationSid},
        {projection: {_id: 1, _sid: 1, isClosed: 1, clientStatus: 1}}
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
      const {value: updatedValue} = await applicationModel.findOneAndUpdate(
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
    },
    forceConfirm: async (applicationSid: string) => {
      log.info(`Forcing confirmation of application=${chalkString(applicationSid)} by administrator`);
      assert(applicationSid, 'Missing required `applicationSid`');

      const application = await applicationModel.findOne({_sid: applicationSid});
      if (!application) {
        throw createError(404);
      }

      const {
        _id: applicationId,
        mission: missionId,
        position,
        organization,
        worker: workerId,
        user: userId
      } = application;

      const {ops} = await enrollmentModel.insertOne({
        application: applicationId,
        mission: missionId!,
        position,
        organization,
        worker: workerId!,
        user: userId
      });
      const enrollment = ops[0];

      // Perform operation
      const {result} = await setWorkerStatus({_id: applicationId} as FilterQuery<Application>, 'confirmed', {
        updatedBy: userId,
        enrollment: enrollment._id,
        clientStatus: 'scheduled'
      });
      if (!result.n) {
        throw createError(412);
      }

      log.info(`application=${chalkString(applicationSid)} has been forcefully confirmed by administrator`);
      return {ok: 1, n: 1};
    }
  });
};
