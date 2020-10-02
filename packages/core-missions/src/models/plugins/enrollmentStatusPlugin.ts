// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import createError from 'http-errors';
import {Model, ObjectId, JsonSchema, SchemaProperties} from '@mongozest/core';
import {FilterQuery, UpdateQuery} from 'mongodb';
import type {Enrollment} from '@joonca/typings';

// Status

type EnrollmentOpenedStatus = 'confirmed' | 'performed';
type EnrollmentClosedStatus = 'cancelled' | 'aborted' | 'deserted' | 'terminated' | 'completed';
type EnrollmentStatus = EnrollmentOpenedStatus | EnrollmentClosedStatus;

const ENROLLMENT_OPEN_STATUS_ENUM: Array<EnrollmentOpenedStatus> = [
  'confirmed', // confirmée
  'performed' // mission effectuée et timesheet disponible
];
const ENROLLMENT_CLOSED_STATUS_ENUM: Array<EnrollmentClosedStatus> = [
  'cancelled', //  annulation manuelle par le client
  'aborted', // abandon par le worker
  'deserted', // non présentation le jour J
  'terminated', // terminated as non-confirmed + mission ended
  'completed' // finalisée avec acceptation de la timesheet
];

// Status defaults

export const ENROLLMENT_STATUS_ENUM: Array<EnrollmentStatus> = [
  ...ENROLLMENT_OPEN_STATUS_ENUM,
  ...ENROLLMENT_CLOSED_STATUS_ENUM
];
export const ENROLLMENT_DEFAULT_STATUS: EnrollmentStatus = 'confirmed';

// Status history schema

export type EnrollmentStatusHistoryItem = {
  status: EnrollmentStatus;
  date: Date;
  user: ObjectId;
};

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

export type EnrollmentStatusPluginProps = {
  status: EnrollmentStatus;
  statusDate: Date;
  statusHistory: EnrollmentStatusHistoryItem[];
  isClosed: boolean;
};

const schemaProps: SchemaProperties<EnrollmentStatusPluginProps> = {
  status: {bsonType: 'string', required: true, enum: ENROLLMENT_STATUS_ENUM, default: ENROLLMENT_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: Date.now},
  statusHistory: {bsonType: 'array', required: true, items: enrollmentStatusHistoryItemSchema, default: []},
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export const enrollmentStatusPlugin = <TSchema extends Enrollment = Enrollment>(model: Model<TSchema>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: EnrollmentStatus) => {
    switch (status) {
      case 'confirmed':
      case 'performed': {
        return {isClosed: false};
      }
      case 'cancelled':
      case 'aborted':
      case 'deserted':
      case 'terminated':
      case 'completed': {
        return {isClosed: true};
      }
      default:
        throw createError(501, `Unhandled enrollment status="${status}"`);
    }
  };

  // Insertion virtuals
  model.pre('insert', async (doc: TSchema) => {
    const {status = ENROLLMENT_DEFAULT_STATUS, statusDate = new Date(), user} = doc;
    Object.assign(doc, getVirtualsForStatus(status));
    doc.statusHistory = [{status, date: statusDate, user}];
  });

  // Update virtuals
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
      Object.assign(update.$push, {statusHistory: {status, date: updateDate, user: updatedBy}});
      Object.assign(update.$set, {statusDate: updateDate});
      Object.assign(update.$set, getVirtualsForStatus(status));
    }
  });
};
