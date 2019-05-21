// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import {Model, ObjectId, JsonSchema, SchemaProperties} from '@mgcrea/mongozest';
import {FilterQuery, UpdateQuery} from 'mongodb';
import {ApplicationSchema} from '../application';

// Status

type ApplicationStatusRole = 'client' | 'worker';
type ApplicationWorkerStatus = 'applying' | 'withdrawn' | 'confirmed' | 'aborted' | 'deserted' | 'vanished';
type ApplicationClientStatus = 'pending' | 'rejected' | 'accepted' | 'cancelled' | 'terminated' | 'scheduled';
type ApplicationStatus = ApplicationWorkerStatus | ApplicationClientStatus;

const APPLICATION_WORKER_STATUS_ENUM: Array<ApplicationWorkerStatus> = [
  'applying', // candidature
  // 'acknowledged', // prise en compte de la réponse du client
  'withdrawn', // annulation avant confirmation de présence
  'confirmed', // confirmation de présence
  'aborted', // annulation après confirmation de présence
  'deserted', // annulation moins de 24h avant l'évènement (ou avant enrollmentDeadline?)
  'vanished' // non présentation le jour J // @TODO enrollment
];
const APPLICATION_CLIENT_STATUS_ENUM: Array<ApplicationClientStatus> = [
  'pending', // en attente
  // 'reviewing', // pris connaissance
  'rejected', // rejet
  'accepted', // acceptation
  'cancelled', // annulation manuelle
  'terminated', // annulation automatique
  'scheduled' // confirmation/programmation
];
const APPLICATION_STATUS_ENUM: Array<ApplicationStatus> = [
  ...APPLICATION_WORKER_STATUS_ENUM,
  ...APPLICATION_CLIENT_STATUS_ENUM
];

// Status defaults

export const APPLICATION_WORKER_DEFAULT_STATUS: ApplicationWorkerStatus = 'applying';
export const APPLICATION_CLIENT_DEFAULT_STATUS: ApplicationClientStatus = 'pending';
export const APPLICATION_DEFAULT_STATUS: ApplicationStatus = APPLICATION_WORKER_DEFAULT_STATUS;

// Status history

export interface ApplicationStatusHistoryItem {
  status: ApplicationStatus;
  role: ApplicationStatusRole;
  date: Date;
  user: ObjectId;
}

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

export interface ApplicationSchemaStatusProps {
  // @deprecated
  latestStatus?: ApplicationStatus;
  latestStatusDate?: Date;
  latestStatusRole?: ApplicationStatusRole;
  // Global status
  status: ApplicationStatus;
  statusDate: Date;
  statusRole: ApplicationStatusRole;
  statusHistory: Array<ApplicationStatusHistoryItem>;
  // Worker status
  workerStatus: ApplicationWorkerStatus;
  workerStatusDate: Date;
  // Client status
  clientStatus: ApplicationClientStatus;
  clientStatusDate: Date;
  // Pseudo-Virtuals
  isClosed: boolean;
}

const schemaProps: SchemaProperties<ApplicationSchemaStatusProps> = {
  // @deprecated
  latestStatus: {
    bsonType: 'string',
    required: true,
    enum: APPLICATION_STATUS_ENUM,
    default: APPLICATION_DEFAULT_STATUS
  },
  latestStatusDate: {bsonType: 'date', required: true, default: Date.now},
  latestStatusRole: {bsonType: 'string', enum: ['worker', 'client']},
  // Global status
  status: {bsonType: 'string', required: true, enum: APPLICATION_STATUS_ENUM, default: APPLICATION_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: Date.now},
  statusRole: {bsonType: 'string', enum: ['worker', 'client']},
  statusHistory: {bsonType: 'array', required: true, items: applicationStatusHistoryItemSchema, default: []},
  // Worker status
  workerStatus: {
    bsonType: 'string',
    required: true,
    enum: APPLICATION_WORKER_STATUS_ENUM,
    default: APPLICATION_WORKER_DEFAULT_STATUS
  },
  workerStatusDate: {bsonType: 'date', required: true, default: Date.now},
  // Client status
  clientStatus: {
    bsonType: 'string',
    required: true,
    enum: APPLICATION_CLIENT_STATUS_ENUM,
    default: APPLICATION_CLIENT_DEFAULT_STATUS
  },
  clientStatusDate: {bsonType: 'date', required: true, default: Date.now},
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export default function applicationStatusPlugin<TSchema extends ApplicationSchema>(model: Model<TSchema>) {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForClientStatus = (status: string) => {
    switch (status) {
      case 'rejected':
      case 'cancelled':
      case 'terminated': {
        return {isClosed: true};
      }
      default: {
        return {};
      }
    }
  };

  const getVirtualsForWorkerStatus = (status: string) => {
    switch (status) {
      case 'withdrawn':
      case 'aborted':
      case 'deserted':
      case 'vanished':
      case 'confirmed': {
        return {isClosed: true};
      }
      default: {
        return {};
      }
    }
  };

  // Insertion virtuals
  model.pre('insert', async (doc: TSchema) => {
    const {status = APPLICATION_DEFAULT_STATUS, statusDate = new Date(), createdBy} = doc;
    Object.assign(doc, getVirtualsForWorkerStatus(status));
    doc.statusHistory = [{status, date: statusDate, user: createdBy, role: 'worker'}];
  });

  // Update virtuals
  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    // clientStatus
    if (update.$set && update.$set.clientStatus) {
      const {clientStatus, updatedBy} = update.$set;
      Object.assign(update.$set, getVirtualsForClientStatus(clientStatus));
      if (!update.$push) {
        update.$push = {};
      }
      const date = new Date();
      update.$push.statusHistory = {status: clientStatus, role: 'client', date, user: updatedBy};
      update.$set.latestStatus = clientStatus;
      update.$set.latestStatusDate = date;
      update.$set.latestStatusRole = 'client';
      update.$set.status = clientStatus;
      update.$set.statusDate = date;
      update.$set.statusRole = 'client';
    }
    // workerStatus
    if (update.$set && update.$set.workerStatus) {
      const {workerStatus, updatedBy} = update.$set;
      Object.assign(update.$set, getVirtualsForWorkerStatus(workerStatus));
      if (!update.$push) {
        update.$push = {};
      }
      const date = new Date();
      update.$push.statusHistory = {status: workerStatus, role: 'worker', date, user: updatedBy};
      update.$set.latestStatus = workerStatus;
      update.$set.latestStatusDate = date;
      update.$set.latestStatusRole = 'worker';
      update.$set.status = workerStatus;
      update.$set.statusDate = date;
      update.$set.statusRole = 'worker';
    }
  });
}
