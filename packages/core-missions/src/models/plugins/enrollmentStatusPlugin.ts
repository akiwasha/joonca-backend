// import log, {chalkString, chalkNumber} from '@joonca/utils-logger';
import type {
  Enrollment,
  EnrollmentClosedStatus,
  EnrollmentOpenedStatus,
  EnrollmentStatus,
  EnrollmentStatusHistoryItem,
  EnrollmentStatusPluginProps
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model} from '@mongozest/core';
import createError from 'http-errors';
import {FilterQuery, UpdateQuery} from 'mongodb';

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

export const ENROLLMENT_STATUS_ENUM: Array<EnrollmentStatus> = [
  ...ENROLLMENT_OPEN_STATUS_ENUM,
  ...ENROLLMENT_CLOSED_STATUS_ENUM
];
export const ENROLLMENT_DEFAULT_STATUS: EnrollmentStatus = 'confirmed';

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

const schemaProps: JsonSchemaProperties<EnrollmentStatusPluginProps> = {
  status: {bsonType: 'string', required: true, enum: ENROLLMENT_STATUS_ENUM, default: ENROLLMENT_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusHistory: {bsonType: 'array', required: true, items: enrollmentStatusHistoryItemSchema, default: []},
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export const enrollmentStatusPlugin = <TSchema extends Enrollment = Enrollment>(model: Model<TSchema>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: EnrollmentStatus): {isClosed: boolean} => {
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
  model.pre('insert', async (_operation, document) => {
    const {status = ENROLLMENT_DEFAULT_STATUS, statusDate = new Date(), user} = document;
    Object.assign(document, getVirtualsForStatus(status));
    document.statusHistory = [{status, date: statusDate, user, role: 'worker'}];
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
      // @ts-expect-error wtf?
      Object.assign(update.$set, getVirtualsForStatus(status));
    }
  });
};
