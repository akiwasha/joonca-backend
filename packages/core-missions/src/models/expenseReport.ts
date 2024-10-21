import {ExpenseReport} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {
  defaultPlugins,
  expenseItemPlugin,
  expenseReportCarrefourPlugin,
  expenseReportLifecycleBehavior,
  expenseReportStatusPlugin
} from './plugins';

const schema: Schema<ExpenseReport> = {
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  invoice: {bsonType: 'objectId', ref: 'Invoice', required: false},
  totalAmount: {bsonType: 'decimal', required: true},
  taxAmount: {bsonType: 'decimal', required: true},
  totalAmountIncludingTaxes: {bsonType: 'decimal', required: true},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class ExpenseReportModel extends Model {
  static modelName = 'ExpenseReport';
  static schema = schema;
  // @TODO add expenseItemStatusPlugin, expenseItemTotalsPlugin, expenseReportTotalsPlugin ?
  static plugins = [
    ...defaultPlugins,
    expenseReportStatusPlugin,
    expenseItemPlugin,
    expenseReportLifecycleBehavior,
    expenseReportCarrefourPlugin
  ];
  static indexes = [[{enrollment: 1, worker: 1}, {unique: true}]];
}
