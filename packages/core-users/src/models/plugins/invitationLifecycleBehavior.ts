import {Invitation, InvitationClientStatus, InvitationWorkerStatus, User, Worker} from '@joonca/typings';
import {FilterQuery, Model, Populated, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';
import {WorkerInvite} from './clientProfileBehavior';
import {notificationsQueue} from '@joonca/bridge-notifications';

const INVITATION_QUERY_PROJECTION = {
  _id: 1,
  _sid: 1,
  organization: 1,
  email: 1,
  user: 1,
  worker: 1
};

export const invitationLifecycleBehavior = (model: Model<Invitation>): void => {
  const invitationModel = model;
  const workerModel = model.otherModel<Worker>('Worker');

  const validateInvitation = (invitation: Populated<Invitation> | null): void => {
    // Missing?
    if (!invitation) {
      throw createError(404, 'Invitation not found');
    }
  };

  const checkInvitationBySid = async (invitationSid: string): Promise<Invitation> => {
    const invitation = await invitationModel.findOne({_sid: invitationSid});
    // const invitation = await invitationModel.findOne({_sid: invitationSid}, {projection: INVITATION_QUERY_PROJECTION});
    validateInvitation(invitation);
    return invitation!;
  };

  const setWorkerStatus = async (
    query: FilterQuery<Invitation>,
    status: InvitationWorkerStatus,
    extraUpdate: Partial<Invitation> = {}
  ) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await invitationModel.updateOne(query, {
      $set: {workerStatus: status, workerStatusDate: date, ...extraUpdate}
    });
  };

  const setClientStatus = async (
    query: FilterQuery<Invitation>,
    status: InvitationClientStatus,
    extraUpdate: Partial<Invitation> = {}
  ) => {
    const date = new Date();
    assert(query && query._id, 'Required identifying query');
    return await invitationModel.updateOne(query, {
      $set: {clientStatus: status, clientStatusDate: date, ...extraUpdate}
    });
  };

  model.addStatics({
    //@NOTE A client is sending a new invitation to an existing user
    clientInvitesExistingUser: async (client: Populated<User>, invitedUser: WithId<User>) => {
      assert(invitedUser, 'Missing required `invitedUser`');
      const {_id: userId, email, worker: workerId} = invitedUser;
      assert(client, 'Missing required `client`');
      const {_id: clientId} = client;
      const {organization: organizationId} = client.client;
      log.info(
        `Client with id=${chalkString(clientId)} belonging to organization ${chalkString(
          organizationId
        )} is inviting user with id=${chalkString(userId)} to join his Favorite Jobers list`
      );

      const userIsAlreadyInvited = await invitationModel.findOne({
        organization: organizationId,
        user: userId
      });

      if (userIsAlreadyInvited) {
        const invitationCount = Number(userIsAlreadyInvited.invitationCount) ?? 0;
        if (invitationCount > 9) {
          throw createError(409, 'You have reached the maximum number of invitations for this user');
        }
        await invitationModel.updateOne({organization: organizationId, user: userId}, {$inc: {invitationCount: 1}});
        return;
      }

      const {ops} = await invitationModel.insertOne({
        organization: organizationId,
        user: userId,
        worker: workerId,
        email,
        createdBy: clientId
      });

      //@NOTE Add the invited worker to the client's favorite jobers
      const {_sid: workerSid} = await workerModel.findById(workerId);
      workerModel.clientFavor(workerSid, client);
    },
    //@NOTE A client is sending a new invitation to a prospective user (ie with no Joonca account)
    clientInvitesProspectUser: async (client: Populated<User>, invite: WorkerInvite) => {
      const prospectUserEmail = invite.email;
      assert(prospectUserEmail, 'Missing required `prospectUserEmail`');
      assert(client, 'Missing required `client`');
      const {_id: clientId} = client;
      const {organization: organizationId} = client.client;
      log.info(
        `Client with id=${chalkString(clientId)} belonging to organization ${chalkString(
          organizationId
        )} is inviting prospect user with email=${chalkString(prospectUserEmail)} to join his Favorite Jobers list`
      );
      const userIsAlreadyInvited = await invitationModel.findOne({
        organization: organizationId,
        email: prospectUserEmail
      });
      if (userIsAlreadyInvited) {
        throw createError(409, 'User is already invited');
      }
      const {ops} = await invitationModel.insertOne({
        organization: organizationId,
        email: prospectUserEmail,
        createdBy: clientId
      });
      await notificationsQueue.add('sendNewWorkerInvite', {
        invite,
        clientId: client.client?._id,
        organizationId: client.client?.organization
      });
      console.log({ops});
    },
    // @NOTE Joonca worker accepts the client's invitation
    workerAcceptsInvitation: async (invitationSid: string, user: Populated<User>) => {
      assert(invitationSid, 'Missing required `invitationSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is accepting invitation=${chalkString(invitationSid)}`
      );

      // Fetch and check invitation
      const invitation = await checkInvitationBySid(invitationSid);
      const {_id: invitationId, clientStatus, workerStatus} = invitation;
      // Check required statuses
      if (!['sent'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      if (workerStatus === 'accepted') {
        throw createError(412, `Already workerStatus="${workerStatus}"`);
      }
      // Perform operation
      const date = new Date();
      const {result} = await invitationModel.updateOne(
        {_id: invitationId, clientStatus, workerStatus},
        {
          $set: {
            workerStatus: 'accepted',
            workerStatusDate: date,
            clientStatus: 'acceptedByWorker',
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
        )}) has accepted its invitation=${chalkString(invitationSid)}`
      );
      // @TODO Send a notification to client ?
      // await notificationsQueue.add('notifyClientAboutAcceptedInvitation', {invitationSid: invitation._sid});
      return {ok: 1, n: 1};
    },
    // @NOTE Joonca worker declines the client's invitation
    workerDeclinesInvitation: async (invitationSid: string, user: Populated<User>) => {
      assert(invitationSid, 'Missing required `invitationSid`');
      const {_id: userId, username} = user;
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      log.info(
        `Worker with id=${chalkString(workerId)} (user.username=${chalkString(
          username
        )}) is declining invitation=${chalkString(invitationSid)}`
      );

      // Fetch and check invitation
      const invitation = await checkInvitationBySid(invitationSid);
      const {_id: invitationId, clientStatus, workerStatus} = invitation;
      // Check required statuses
      if (!['sent'].includes(clientStatus)) {
        throw createError(412, `Unhandled clientStatus="${clientStatus}"`);
      }
      if (workerStatus === 'declined') {
        throw createError(412, `Already workerStatus="${workerStatus}"`);
      }
      // Perform operation
      const date = new Date();
      const {result} = await invitationModel.updateOne(
        {_id: invitationId, clientStatus, workerStatus},
        {
          $set: {
            workerStatus: 'declined',
            workerStatusDate: date,
            clientStatus: 'declinedByWorker',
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
        )}) has declined its invitation=${chalkString(invitationSid)}`
      );
      // @TODO Send a notification to client ?
      // await notificationsQueue.add('notifyClientAboutDeclinedInvitation', {invitationSid: invitation._sid});
      return {ok: 1, n: 1};
    }
  });
};
