// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import createError from 'http-errors';
import {Model, ObjectId, JsonSchema, SchemaProperties} from '@mgcrea/mongozest';
import {FilterQuery, UpdateQuery} from 'mongodb';
import {MissionSchema} from '../mission';
import {IS_TEST} from 'src/config/env';

// Status

type MissionOpenStatus = 'draft' | 'published' | 'scheduled' | 'started';
type MissionClosedStatus = 'cancelled' | 'terminated' | 'aborted' | 'ended';
type MissionStatus = MissionOpenStatus | MissionClosedStatus;

const MISSION_OPEN_STATUS_ENUM: Array<MissionOpenStatus> = [
  'draft', // mission en brouillon
  'published', // mission publiée
  'scheduled', // mission programmée
  'started' // mission démarrée
];
const MISSION_CLOSED_STATUS_ENUM: Array<MissionClosedStatus> = [
  'cancelled', // mission annulée manuellement par le client
  'terminated', // mission annulée automatiquement
  'ended' // mission terminée
];

// Status defaults

export const MISSION_STATUS_ENUM: Array<MissionStatus> = [...MISSION_OPEN_STATUS_ENUM, ...MISSION_CLOSED_STATUS_ENUM];
export const MISSION_DEFAULT_STATUS: MissionStatus = 'draft';

// Status history

export interface MissionStatusHistoryItem {
  status: MissionStatus;
  date: Date;
  user: ObjectId;
}

export const missionStatusHistoryItemSchema: JsonSchema<MissionStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: MISSION_STATUS_ENUM},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

// Actual plugin schema

export interface MissionSchemaStatusProps {
  status: MissionStatus;
  statusDate: Date;
  statusHistory: Array<MissionStatusHistoryItem>;
  isDraft: boolean;
  isPublished: boolean;
  isScheduled: boolean;
  isClosed: boolean;
}

const schemaProps: SchemaProperties<MissionSchemaStatusProps> = {
  status: {bsonType: 'string', required: true, enum: MISSION_STATUS_ENUM, default: MISSION_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: Date.now},
  statusHistory: {bsonType: 'array', required: true, items: missionStatusHistoryItemSchema, default: []},
  // Pseudo-Virtuals
  isDraft: {bsonType: 'bool', default: true},
  isPublished: {bsonType: 'bool', default: false}, // visible on the main website
  // isFullfilled: {bsonType: 'bool', default: true}, // ready to be scheduled
  isScheduled: {bsonType: 'bool', default: false}, // visible on the main website
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export default function missionApplicationBehavior<TSchema extends MissionSchema>(model: Model<TSchema>) {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: MissionStatus) => {
    switch (status) {
      case 'draft': {
        return {isDraft: true, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'published': {
        return {isDraft: false, isPublished: true, isClosed: false, isScheduled: false};
      }
      case 'scheduled': {
        return {isDraft: false, isPublished: true, isClosed: false, isScheduled: true};
      }
      // ?
      case 'started': {
        return {isDraft: false, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'terminated':
      case 'cancelled':
      case 'aborted':
      case 'ended': {
        return {isDraft: false, isPublished: false, isClosed: true, isScheduled: false};
      }
      default:
        throw createError(501, `Unhandled mission status="${status}"`);
    }
  };

  // React to status
  model.pre('insert', async (doc: TSchema) => {
    const {status = MISSION_DEFAULT_STATUS, statusDate = new Date(), createdBy} = doc;
    Object.assign(doc, getVirtualsForStatus(status));
    // Relax createdBy constraint during tests
    const user = IS_TEST && !createdBy ? new ObjectId() : createdBy;
    doc.statusHistory = [{status, date: statusDate, user}];
  });

  // React to status updates
  model.pre('updateOne', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.status) {
      const doc = await model.findOne(_filter, {projection: {status: 1}});
      if (!doc || update.$set.status === doc.status) {
        return;
      }
      const {status, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      const updateDate = new Date();
      update.$push.statusHistory = {status, date: updateDate, user: updatedBy};
      Object.assign(update.$set, {statusDate: updateDate});
      Object.assign(update.$set, getVirtualsForStatus(status));
    }
  });
}
