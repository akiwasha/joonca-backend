// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import createError from 'http-errors';
import {Model, ObjectId, JsonSchema, SchemaProperties} from '@mgcrea/mongozest';
import {FilterQuery, UpdateQuery} from 'mongodb';
import {EnrollmentSchema} from '../enrollment';

// Status

type EnrollmentOpenStatus = 'confirmed';
type EnrollmentClosedStatus = 'cancelled' | 'aborted' | 'deserted' | 'ended' | 'terminated';
type EnrollmentStatus = EnrollmentOpenStatus | EnrollmentClosedStatus;

const ENROLLMENT_OPEN_STATUS_ENUM: Array<EnrollmentOpenStatus> = [
  'confirmed' // confirmée
];
const ENROLLMENT_CLOSED_STATUS_ENUM: Array<EnrollmentClosedStatus> = [
  'cancelled', //  annulation manuelle avant schedule
  'aborted', // annulation après schedule mais avant mission
  'deserted', // non présentation le jour J
  'ended', // enrollment terminée
  'terminated' // terminated as non-confirmed + mission ended
];

// Status defaults

export const ENROLLMENT_STATUS_ENUM: Array<EnrollmentStatus> = [
  ...ENROLLMENT_OPEN_STATUS_ENUM,
  ...ENROLLMENT_CLOSED_STATUS_ENUM
];
export const ENROLLMENT_DEFAULT_STATUS: EnrollmentStatus = 'confirmed';

// Status history schema

export interface EnrollmentStatusHistoryItem {
  status: EnrollmentStatus;
  date: Date;
  user: ObjectId;
}

export const enrollmentStatusHistoryItemSchema: JsonSchema<EnrollmentStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: ENROLLMENT_STATUS_ENUM},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

// Actual plugin schema

export interface EnrollmentSchemaStatusProps {
  status: EnrollmentStatus;
  statusDate: Date;
  statusHistory: Array<EnrollmentStatusHistoryItem>;
  isClosed: boolean;
}

const schemaProps: SchemaProperties<EnrollmentSchemaStatusProps> = {
  status: {bsonType: 'string', required: true, enum: ENROLLMENT_STATUS_ENUM, default: ENROLLMENT_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: Date.now},
  statusHistory: {bsonType: 'array', required: true, items: enrollmentStatusHistoryItemSchema, default: []},
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export default function enrollmentStatusPlugin<TSchema extends EnrollmentSchema>(model: Model<TSchema>) {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: EnrollmentStatus) => {
    switch (status) {
      case 'confirmed': {
        return {isClosed: false};
      }
      case 'cancelled': {
        return {isClosed: true};
      }
      case 'aborted': {
        return {isClosed: true};
      }
      case 'deserted': {
        return {isClosed: true};
      }
      case 'terminated': {
        return {isClosed: true};
      }
      case 'ended': {
        return {isClosed: true};
      }
      default:
        throw createError(501, `Unhandled enrollment status="${status}"`);
    }
  };

  // Insertion virtuals
  model.pre('insert', async (doc: TSchema) => {
    const {status = ENROLLMENT_DEFAULT_STATUS, statusDate = new Date(), createdBy} = doc;
    Object.assign(doc, getVirtualsForStatus(status));
    doc.statusHistory = [{status, date: statusDate, user: createdBy}];
  });

  // Update virtuals
  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.status) {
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
