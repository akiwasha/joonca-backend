import {Invitation, InvitationClientStatus, InvitationWorkerStatus, User, Worker} from '@joonca/typings';
import {FilterQuery, Model, Populated, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';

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
      const {
        _id: userId,
        _sid: userSid,
        firstName: userFirstName,
        lastName: userLastName,
        email,
        phoneNumber: userPhoneNumber,
        isBlocked: userIsBlocked = false,
        avatar: userAvatar,
        worker: workerId
      } = invitedUser;
      assert(client, 'Missing required `client`');
      const {_id: clientId} = client;
      const {organization: organizationId} = client.client;
      log.info(
        `Client with id=${chalkString(clientId)} belonging to organization ${chalkString(
          organizationId
        )} is inviting user with id=${chalkString(userId)} to join his Favorite Jobers list`
      );

      const {
        _sid: workerSid,
        gender: workerGender = 'male',
        nationality: workerNationality = 'fr'
      } = await workerModel.findById(workerId);

      const {ops} = await invitationModel.insertOne({
        organization: organizationId,
        email,
        user: {
          _id: userId,
          _sid: userSid,
          firstName: userFirstName,
          lastName: userLastName,
          phoneNumber: userPhoneNumber,
          isBlocked: userIsBlocked,
          avatar: userAvatar
        },
        worker: {
          _id: workerId,
          _sid: workerSid,
          gender: workerGender,
          nationality: workerNationality
        },
        createdBy: clientId
      });
      console.log({ops});

      //@NOTE Add the invited worker to the client's favorite jobers
      workerModel.clientFavor(workerSid, client);
    },
    //@NOTE A client is sending a new invitation to a prospective user (ie with no Joonca account)
    clientInvitesProspectUser: async (client: Populated<User>, prospectUserEmail: string) => {
      assert(prospectUserEmail, 'Missing required `prospectUserEmail`');
      assert(client, 'Missing required `client`');
      const {_id: clientId} = client;
      const {organization: organizationId} = client.client;
      log.info(
        `Client with id=${chalkString(clientId)} belonging to organization ${chalkString(
          organizationId
        )} is inviting prospect user with email=${chalkString(prospectUserEmail)} to join his Favorite Jobers list`
      );
      const {ops} = await invitationModel.insertOne({
        organization: organizationId,
        email: prospectUserEmail,
        createdBy: clientId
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
