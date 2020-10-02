import {Model, ObjectId, JsonSchema, SchemaProperties} from '@mongozest/core';
import type {FilterQuery, UpdateQuery} from 'mongodb';
import type {Timesheet} from '@joonca/typings';
import assert from 'assert';

// Status

type TimesheetOpenedStatus = 'draft' | 'submitted' | 'corrected' | 'updated' | 'reverted';
type TimesheetClosedStatus = 'validated';
export type TimesheetStatus = TimesheetOpenedStatus | TimesheetClosedStatus;

const TIMESHEET_OPENED_STATUS_ENUM: Array<TimesheetOpenedStatus> = [
  'draft', // brouillon
  'submitted', // créée
  'corrected', // corrigée
  'updated', // modifiée
  'reverted' // restaurée
];
const TIMESHEET_CLOSED_STATUS_ENUM: Array<TimesheetClosedStatus> = [
  'validated' // validée
];

// Status defaults

export const TIMESHEET_STATUS_ENUM: Array<TimesheetStatus> = [
  ...TIMESHEET_OPENED_STATUS_ENUM,
  ...TIMESHEET_CLOSED_STATUS_ENUM
];
export const TIMESHEET_DEFAULT_STATUS: TimesheetStatus = 'draft';

// Status history schema

export type TimesheetStatusHistoryItem = {
  status: TimesheetStatus;
  date: Date;
  role: 'client' | 'worker';
  user: ObjectId;
};

export const timesheetStatusHistoryItemSchema: JsonSchema<TimesheetStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: TIMESHEET_STATUS_ENUM, required: true},
    date: {bsonType: 'date', default: Date.now, required: true},
    role: {bsonType: 'string', enum: ['worker', 'client'], required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true}
  }
};

// Actual plugin schema

export type TimesheetStatusPluginProps = {
  status: TimesheetStatus;
  statusDate: Date;
  statusHistory: TimesheetStatusHistoryItem[];
  statusRole: 'client' | 'worker';
  statusBy: ObjectId;
  createdByRole: 'client' | 'worker';
  isClosed: boolean;
  isValidated: boolean;
  validatedAt: Date;
};

const schemaProps: SchemaProperties<TimesheetStatusPluginProps> = {
  status: {bsonType: 'string', required: true, enum: TIMESHEET_STATUS_ENUM, default: TIMESHEET_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: Date.now},
  statusRole: {bsonType: 'string', required: true, enum: ['worker', 'client'], default: 'client'}, // usually created by a client
  statusBy: {bsonType: 'objectId', ref: 'User', required: true, default: '${user}'},
  statusHistory: {bsonType: 'array', required: true, items: timesheetStatusHistoryItemSchema, default: []},
  createdByRole: {bsonType: 'string', required: true, enum: ['worker', 'client'], default: 'client'}, // usually created by a client
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false}, // no more status changes allowed
  isValidated: {bsonType: 'bool', default: false},
  validatedAt: {bsonType: 'date'}
};

export const timesheetStatusPlugin = <TSchema extends Timesheet = Timesheet>(model: Model<TSchema>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: TimesheetStatus) => {
    assert(TIMESHEET_STATUS_ENUM.includes(status), `Unexpected timesheet status="${status}"`);
    if (TIMESHEET_CLOSED_STATUS_ENUM.includes(status as TimesheetClosedStatus)) {
      return {isClosed: true};
    }
    if (TIMESHEET_OPENED_STATUS_ENUM.includes(status as TimesheetOpenedStatus)) {
      return {isClosed: false};
    }
  };

  // Insertion virtuals
  model.pre('insert', async (doc: TSchema) => {
    const {status = TIMESHEET_DEFAULT_STATUS, statusRole, statusDate = new Date(), user} = doc;
    Object.assign(doc, getVirtualsForStatus(status));
    doc.statusHistory = [{status, role: statusRole, date: statusDate, user}];
    doc.createdByRole = statusRole;
  });

  // Update virtuals
  model.pre('updateOne', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.status) {
      const doc = await model.findOne(_filter, {projection: {status: 1}});
      if (!doc || update.$set.status === doc.status) {
        return;
      }
      const {status, statusRole, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      const updateDate = new Date();
      Object.assign(update.$push, {statusHistory: {status, date: updateDate, role: statusRole, user: updatedBy}});
      Object.assign(update.$set, {statusDate: updateDate});
      Object.assign(update.$set, getVirtualsForStatus(status));
      if (status === 'validated') {
        Object.assign(update.$set, {isValidated: true, validatedAt: new Date()});
      }
    }
  });
};
