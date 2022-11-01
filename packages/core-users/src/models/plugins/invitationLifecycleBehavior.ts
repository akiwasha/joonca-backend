import {Invitation, InvitationClientStatus, InvitationWorkerStatus, User} from '@joonca/typings';
import {FilterQuery, Model, Populated, WithId} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';

const INVITATION_QUERY_PROJECTION = {
  _id: 1,
  _sid: 1,
  organization: 1,
  email: 1
};

export const invitationLifecycleBehavior = (model: Model<Invitation>): void => {
  const invitationModel = model;

  const validateInvitation = (invitation: Populated<Invitation> | null): void => {
    // Missing?
    if (!invitation) {
      throw createError(404, 'Invitation not found');
    }
  };

  const checkInvitationBySid = async (invitationSid: string): Promise<Invitation> => {
    const invitation = await invitationModel.findOne({_sid: invitationSid}, {projection: INVITATION_QUERY_PROJECTION});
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
    clientInvitesExistingUser: async (client: User, invitedUser: WithId<User>) => {
      assert(invitedUser, 'Missing required `invitedUser`');
      const {_id: userId, email} = invitedUser;
      assert(client, 'Missing required `client`');
      const {_id: clientId} = client;
      const {organization: organizationId} = client.client;
      log.info(
        `Client with id=${chalkString(clientId)} belonging to organization ${chalkString(
          organizationId
        )} is inviting user with id=${chalkString(userId)} to join his Favorite Jobers list`
      );

      const {ops} = await invitationModel.insertOne({organization: organizationId, email, user: userId});
      console.log({ops});
    },
    //@NOTE A client is sending a new invitation to a prospective user (ie with no Joonca account)
    clientInvitesProspectUser: async (client: User, prospectUserEmail: string) => {
      assert(prospectUserEmail, 'Missing required `prospectUserEmail`');
      assert(client, 'Missing required `client`');
      const {_id: clientId} = client;
      const {organization: organizationId} = client.client;
      log.info(
        `Client with id=${chalkString(clientId)} belonging to organization ${chalkString(
          organizationId
        )} is inviting prospect user with email=${chalkString(prospectUserEmail)} to join his Favorite Jobers list`
      );
      const {ops} = await invitationModel.insertOne({organization: organizationId, email: prospectUserEmail});
      console.log({ops});
    }
  });
};
