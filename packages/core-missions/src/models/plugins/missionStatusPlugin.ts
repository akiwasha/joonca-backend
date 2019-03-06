// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import createError from 'http-errors';
import {Model} from '@mgcrea/mongozest';

const MISSION_OPEN_STATUS_ENUM = [
  'draft', // brouillon
  'published', // publiée
  // 'fullfilled', // complète
  'scheduled', // programmée
  'started' // démarrée
];
const MISSION_CLOSED_STATUS_ENUM = [
  'cancelled', //  annulation manuelle avant schedule
  'terminated', // annulation automatique avant schedule
  'aborted', // annulation après schedule
  'ended' // mission terminée
];

export const MISSION_STATUS_ENUM = [...MISSION_OPEN_STATUS_ENUM, ...MISSION_CLOSED_STATUS_ENUM];

export const missionStatusSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: MISSION_STATUS_ENUM},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

export default function missionApplicationBehavior<TSchema>(model: Model<TSchema>) {
  model.addSchemaProperties({
    status: {bsonType: 'string', required: true, enum: MISSION_STATUS_ENUM, default: 'draft'},
    statusDate: {bsonType: 'date', required: true, default: Date.now},
    statusHistory: {bsonType: 'array', required: true, items: missionStatusSchema, default: []},
    // Pseudo-Virtuals
    isDraft: {bsonType: 'bool', default: true},
    isPublished: {bsonType: 'bool', default: false}, // visible on the main website
    // isFullfilled: {bsonType: 'bool', default: true}, // ready to be scheduled
    isScheduled: {bsonType: 'bool', default: false}, // visible on the main website
    isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
  });

  const getVirtualsForStatus = (status: string) => {
    switch (status) {
      case 'draft': {
        return {isDraft: true, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'published': {
        return {isDraft: false, isPublished: true, isClosed: false, isScheduled: false};
      }
      case 'terminated': {
        return {isDraft: false, isPublished: false, isClosed: true, isScheduled: false};
      }
      case 'scheduled': {
        return {isDraft: false, isPublished: false, isClosed: false, isScheduled: true};
      }
      case 'started': {
        return {isDraft: false, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'cancelled': {
        return {isDraft: false, isPublished: false, isClosed: true, isScheduled: false};
      }
      case 'aborted': {
        return {isDraft: false, isPublished: false, isClosed: true, isScheduled: false};
      }
      default:
        throw createError(501, `Unhandled mission status="${status}"`);
    }
  };

  // React to status
  model.pre('insert', async <T>(doc: T) => {
    const {status = 'draft'} = doc;
    Object.assign(doc, getVirtualsForStatus(status));
  });

  // React to status updates
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.status) {
      const {status, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      update.$push.statusHistory = {status, date: new Date(), user: updatedBy};
      Object.assign(update.$set, {statusDate: Date.now()});
      Object.assign(update.$set, getVirtualsForStatus(status));
    }
  });
}
