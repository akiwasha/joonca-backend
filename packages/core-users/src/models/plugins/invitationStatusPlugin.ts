import {
  Invitation,
  InvitationClientStatus,
  InvitationStatus,
  InvitationStatusHistoryItem,
  InvitationStatusPluginProps,
  InvitationWorkerStatus
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model, WriteableUpdateQuery} from '@mongozest/core';
import assert from 'assert';
import logger, {chalkString} from 'src/utils/logger';

const INVITATION_WORKER_STATUS_ENUM: Array<InvitationWorkerStatus> = [
  'pending', // invitation en attente de réponse
  'accepted', // invitation acceptée
  'declined' /// invitation déclinée
];

const INVITATION_CLIENT_STATUS_ENUM: Array<InvitationClientStatus> = [
  'sent', // invitation envoyée au worker
  'acceptedByWorker', // invitation acceptée par le worker
  'declinedByWorker' /// invitation déclinée par le worker
];

const INVITATION_STATUS_ENUM: Array<InvitationStatus> = [
  ...INVITATION_WORKER_STATUS_ENUM,
  ...INVITATION_CLIENT_STATUS_ENUM
];

export const INVITATION_WORKER_DEFAULT_STATUS: InvitationWorkerStatus = 'pending';
export const INVITATION_CLIENT_DEFAULT_STATUS: InvitationClientStatus = 'sent';
export const INVITATION_DEFAULT_STATUS: InvitationStatus = INVITATION_CLIENT_DEFAULT_STATUS;

export const invitationStatusHistoryItemSchema: JsonSchema<InvitationStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: INVITATION_STATUS_ENUM},
    role: {bsonType: 'string', enum: ['worker', 'client']},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User', required: false},
    email: {bsonType: 'string'}
  }
};

// Actual plugin schema
const schemaProps: JsonSchemaProperties<InvitationStatusPluginProps> = {
  // Global status
  status: {bsonType: 'string', required: true, enum: INVITATION_STATUS_ENUM, default: INVITATION_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusRole: {bsonType: 'string', enum: ['worker', 'client']},
  statusHistory: {bsonType: 'array', required: true, items: invitationStatusHistoryItemSchema, default: []},
  // Worker status
  workerStatus: {
    bsonType: 'string',
    required: true,
    enum: INVITATION_WORKER_STATUS_ENUM,
    default: INVITATION_WORKER_DEFAULT_STATUS
  },
  workerStatusDate: {bsonType: 'date', required: true, default: () => new Date()},
  // Client status
  clientStatus: {
    bsonType: 'string',
    required: true,
    enum: INVITATION_CLIENT_STATUS_ENUM,
    default: INVITATION_CLIENT_DEFAULT_STATUS
  },
  clientStatusDate: {bsonType: 'date', required: true, default: () => new Date()}
};

export const invitationStatusPlugin = (model: Model<Invitation>): void => {
  model.addSchemaProperties(schemaProps);

  // Insertion virtuals
  model.pre('insert', async (_operation, document) => {
    const {
      status = INVITATION_DEFAULT_STATUS,
      statusRole = 'client',
      statusDate = new Date(),
      user,
      email,
      createdBy
    } = document;
    if (!document.statusHistory || !document.statusHistory.length) {
      if (user) {
        document.statusHistory = [{status, date: statusDate, user, email, role: statusRole}];
        document.createdBy = createdBy;
      } else {
        document.statusHistory = [{status, date: statusDate, email, role: statusRole}];
        document.createdBy = createdBy;
      }
    }
  });

  const setUpdateStatus = (update: WriteableUpdateQuery<Invitation>) => {
    // clientStatus
    if (!update.$set?.status && update.$set?.clientStatus) {
      const {clientStatus, updatedBy} = update.$set;
      const date = new Date();
      if (!update.$set.statusHistory) {
        if (!update.$push) {
          update.$push = {};
        }
        update.$push.statusHistory = {status: clientStatus, role: 'client', date, user: updatedBy!};
      }
      update.$set.clientStatusDate = date;
      update.$set.status = clientStatus;
      update.$set.statusDate = date;
      update.$set.statusRole = 'client';
    }
    // workerStatus
    if (!update.$set?.status && update.$set?.workerStatus) {
      const {workerStatus, updatedBy} = update.$set;
      const date = new Date();
      if (!update.$set.statusHistory) {
        if (!update.$push) {
          update.$push = {};
        }
        update.$push.statusHistory = {status: workerStatus, role: 'worker', date, user: updatedBy!};
      }
      update.$set.workerStatusDate = date;
      update.$set.status = workerStatus;
      update.$set.statusDate = date;
      update.$set.statusRole = 'worker';
    }
  };

  // Update virtuals
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set?.clientStatus) {
      const doc = await model.findOne(_filter, {projection: {clientStatus: 1}});
      if (doc?.status === update.$set.clientStatus) {
        logger.warn(`Ignoring identical invitation clientStatus update=${chalkString(doc?.clientStatus)}`);
        return;
      }
      setUpdateStatus(update);
    }
    if (update.$set?.workerStatus) {
      const doc = await model.findOne(_filter, {projection: {workerStatus: 1}});
      if (doc?.status === update.$set.workerStatus) {
        logger.warn(`Ignoring identical invitation workerStatus update=${chalkString(doc?.workerStatus)}`);
        return;
      }
      setUpdateStatus(update);
    }
  });

  model.pre('updateMany', async (_operation, _filter, update) => {
    setUpdateStatus(update);
  });
};
