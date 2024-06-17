// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import {
  Application,
  ApplicationClientStatus,
  ApplicationSharedStatus,
  ApplicationStatus,
  ApplicationStatusHistoryItem,
  ApplicationStatusPluginProps,
  ApplicationWorkerStatus,
  Client,
  Organization
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model, ObjectId, WriteableUpdateQuery} from '@mongozest/core';
import assert from 'assert';
import logger, {chalkString} from 'src/utils/logger';

const APPLICATION_SHARED_STATUS_ENUM: Array<ApplicationSharedStatus> = [
  'withdrawn' // candidature retirée (eg. avant de confirmation de présence)
];
const APPLICATION_WORKER_STATUS_ENUM: Array<ApplicationWorkerStatus> = [
  'applying', // candidature créée
  // 'acknowledged', // prise en compte de la réponse du client
  'confirmed' // présence confirmée, création d'un enrollment (inscription)
];
const APPLICATION_CLIENT_STATUS_ENUM: Array<ApplicationClientStatus> = [
  'pending', // candidature en attente de réponse
  // 'reviewing', // pris connaissance
  'rejected', // candidature rejetée
  'queued', // candidature acceptée mais mission complète
  'accepted', // candidature acceptée
  'scheduled', // candidature acceptée et mission programmée
  'cancelled', // candidature annulée suite à l'annulation de la mission
  'terminated' // candidature annulée suite à la clôture automatique de la mission
];

const APPLICATION_STATUS_ENUM: Array<ApplicationStatus> = [
  ...APPLICATION_WORKER_STATUS_ENUM,
  ...APPLICATION_CLIENT_STATUS_ENUM,
  ...APPLICATION_SHARED_STATUS_ENUM
];

export const APPLICATION_WORKER_DEFAULT_STATUS: ApplicationWorkerStatus = 'applying';
export const APPLICATION_CLIENT_DEFAULT_STATUS: ApplicationClientStatus = 'pending';
export const APPLICATION_DEFAULT_STATUS: ApplicationStatus = APPLICATION_WORKER_DEFAULT_STATUS;
// export const CLIENT_DEFAULT_DEADLINE_WINDOW = 2 * 864e5; //2days
export const CLIENT_DEFAULT_DEADLINE_WINDOW = 10 * 864e5; // 10 days

export const applicationStatusHistoryItemSchema: JsonSchema<ApplicationStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: APPLICATION_STATUS_ENUM},
    role: {bsonType: 'string', enum: ['worker', 'client']},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

// Actual plugin schema
const schemaProps: JsonSchemaProperties<ApplicationStatusPluginProps> = {
  // Global status
  status: {bsonType: 'string', required: true, enum: APPLICATION_STATUS_ENUM, default: APPLICATION_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusRole: {bsonType: 'string', enum: ['worker', 'client']},
  statusHistory: {bsonType: 'array', required: true, items: applicationStatusHistoryItemSchema, default: []},
  // Worker status
  workerStatus: {
    bsonType: 'string',
    required: true,
    enum: APPLICATION_WORKER_STATUS_ENUM.concat(APPLICATION_SHARED_STATUS_ENUM),
    default: APPLICATION_WORKER_DEFAULT_STATUS
  },
  workerStatusDate: {bsonType: 'date', required: true, default: () => new Date()},
  // Client status
  clientStatus: {
    bsonType: 'string',
    required: true,
    enum: APPLICATION_CLIENT_STATUS_ENUM.concat(APPLICATION_SHARED_STATUS_ENUM),
    default: APPLICATION_CLIENT_DEFAULT_STATUS
  },
  clientStatusDate: {bsonType: 'date', required: true, default: () => new Date()},
  clientStatusDeadline: {bsonType: 'date', required: false},
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export const applicationStatusPlugin = (model: Model<Application>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForClientStatus = (status: ApplicationClientStatus) => {
    assert(APPLICATION_STATUS_ENUM.includes(status), `Unexpected application status="${status}"`);
    switch (status) {
      case 'rejected':
      case 'withdrawn': {
        return {isClosed: true};
      }
      case 'cancelled':
      case 'terminated': {
        return {isClosed: true};
      }
      default: {
        return {};
      }
    }
  };

  const getVirtualsForWorkerStatus = (status: ApplicationWorkerStatus) => {
    switch (status) {
      case 'withdrawn': {
        return {isClosed: true};
      }
      case 'confirmed':
      case 'terminated': {
        return {isClosed: true};
      }
      default: {
        return {};
      }
    }
  };

  // Insertion virtuals
  model.pre('insert', async (_operation, document) => {
    const {status = APPLICATION_DEFAULT_STATUS, statusRole = 'worker', statusDate = new Date(), user} = document;
    // @ts-expect-error wtf
    Object.assign(document, getVirtualsForWorkerStatus(status));
    if (!document.statusHistory || !document.statusHistory.length) {
      document.statusHistory = [{status, date: statusDate, user, role: statusRole}];
    }
  });

  const setUpdateStatus = (update: WriteableUpdateQuery<Application>, organization?: Organization | null) => {
    // clientStatus
    if (!update.$set?.status && update.$set?.clientStatus) {
      const {clientStatus, updatedBy} = update.$set;
      Object.assign(update.$set, getVirtualsForClientStatus(clientStatus));
      const date = new Date();
      if (!update.$set.statusHistory) {
        if (!update.$push) {
          update.$push = {};
        }
        update.$push.statusHistory = {status: clientStatus, role: 'client', date, user: updatedBy!};
      }
      const clientApplicationDeadlineWindow = organization?.applicationDeadlineWindow ?? CLIENT_DEFAULT_DEADLINE_WINDOW;
      update.$set.clientStatusDate = date;
      update.$set.clientStatusDeadline = new Date(date.getTime() + clientApplicationDeadlineWindow);
      update.$set.status = clientStatus;
      update.$set.statusDate = date;
      update.$set.statusRole = 'client';
    }
    // workerStatus
    if (!update.$set?.status && update.$set?.workerStatus) {
      const {workerStatus, updatedBy} = update.$set;
      Object.assign(update.$set, getVirtualsForWorkerStatus(workerStatus));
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
      const doc = await model.findOne(_filter, {projection: {clientStatus: 1, organization: 1}});
      if (doc?.status === update.$set.clientStatus) {
        logger.warn(`Ignoring identical application clientStatus update=${chalkString(doc?.clientStatus)}`);
        return;
      }
      const organization = await model
        .otherModel<Organization>('Organization')
        .findById(doc?.organization as ObjectId, {projection: {applicationDeadlineWindow: 1}});
      setUpdateStatus(update, organization);
    }
    if (update.$set?.workerStatus) {
      const doc = await model.findOne(_filter, {projection: {workerStatus: 1}});
      if (doc?.status === update.$set.workerStatus) {
        logger.warn(`Ignoring identical application workerStatus update=${chalkString(doc?.workerStatus)}`);
        return;
      }
      setUpdateStatus(update);
    }
  });

  model.pre('updateMany', async (_operation, _filter, update) => {
    setUpdateStatus(update);
  });
};
