import {Model} from '@mgcrea/mongozest';
// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import createError from 'http-errors';

const APPLICATION_WORKER_STATUS_ENUM = [
  'applying', // candidature
  // 'acknowledged', // prise en compte de la réponse du client
  'withdrawn', // annulation avant confirmation de présence
  'confirmed', // confirmation de présence
  'aborted', // annulation après confirmation de présence
  'deserted', // annulation moins de 24h avant l'évènement (ou avant enrollmentDeadline?)
  'vanished' // non présentation le jour J // @TODO enrollment
];
const APPLICATION_CLIENT_STATUS_ENUM = [
  'pending', // en attente
  // 'reviewing', // pris connaissance
  'rejected', // rejet
  'accepted', // acceptation
  'cancelled', // annulation manuelle
  'terminated', // annulation automatique
  'scheduled' // confirmation/programmation
];
const APPLICATION_STATUS_ENUM = [...APPLICATION_WORKER_STATUS_ENUM, ...APPLICATION_CLIENT_STATUS_ENUM];

const applicationStatusSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: APPLICATION_STATUS_ENUM},
    role: {bsonType: 'string', enum: ['worker', 'client']},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

export default function missionApplicationBehavior<TSchema>(model: Model<TSchema>) {
  model.addSchemaProperties({
    // status: {bsonType: 'string', required: true, enum: APPLICATION_STATUS_ENUM, default: 'draft'},
    statusHistory: {bsonType: 'array', required: true, items: applicationStatusSchema},
    latestStatus: {bsonType: 'string', enum: APPLICATION_STATUS_ENUM, default: 'applying'},
    latestStatusDate: {bsonType: 'date', default: Date.now},
    // worker
    workerStatus: {bsonType: 'string', enum: APPLICATION_WORKER_STATUS_ENUM, default: 'applying'},
    workerStatusDate: {bsonType: 'date', default: Date.now},
    clientStatus: {
      bsonType: 'string',
      enum: APPLICATION_CLIENT_STATUS_ENUM,
      default: 'pending'
    },
    clientStatusDate: {bsonType: 'date', default: Date.now},
    // Pseudo-Virtuals
    isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
  });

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

  // React to status
  // model.pre('insert', async <T>(doc: T) => {
  //   const {status = 'draft'} = doc;
  //   Object.assign(doc, getVirtualsForStatus(status));
  // });

  // React to status updates
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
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
    }
  });
}
