import {JsonSchema, Model, Schema} from '@mongozest/core';
import type {Timesheet, TimesheetWorkPeriod} from '@joonca/typings';
import {defaultPlugins, timesheetHoursPlugin, timesheetLifecycleBehavior, timesheetStatusPlugin} from './plugins';

export const workPeriodSchema: JsonSchema<TimesheetWorkPeriod> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    startDate: {bsonType: 'date', required: true}, // utc!
    endDate: {bsonType: 'date', required: true} // utc!
  }
};

const schema: Schema<Timesheet> = {
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: true},
  orderForm: {bsonType: 'objectId', ref: 'OrderForm', required: true},
  expenseReport: {bsonType: 'objectId', ref: 'ExpenseReport', required: false},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},

  // workHours: {
  //   bsonType: 'object',
  //   additionalProperties: false,
  //   properties: {
  //     day: {bsonType: 'decimal', required: true},
  //     night: {bsonType: 'decimal', required: true},
  //     total: {bsonType: 'decimal', required: true}
  //   }
  // },
  workPeriods: {
    bsonType: 'array',
    required: true,
    minItems: 1,
    items: workPeriodSchema
  },
  blames: {bsonType: 'array', items: {bsonType: 'string'}, required: false, default: []},
  wasFullfilled: {bsonType: 'bool', default: false},
  wasBlacklisted: {bsonType: 'bool', default: false},
  correction: {
    bsonType: 'object',
    additionalProperties: false,
    required: false,
    properties: {
      workPeriods: {
        bsonType: 'array',
        required: true,
        minItems: 1,
        items: workPeriodSchema
      },
      status: {
        bsonType: 'string',
        required: true,
        enum: ['pending', 'accepted', 'refused']
      },
      comment: {bsonType: 'string', required: false},
      reply: {bsonType: 'string', required: false},
      date: {bsonType: 'date', required: true}
    }
  },
  // custom number to add on the invoice
  customNumber: {bsonType: 'string', required: false},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class TimesheetModel extends Model {
  static modelName = 'Timesheet';
  static schema = schema;
  static plugins = [...defaultPlugins, timesheetStatusPlugin, timesheetLifecycleBehavior, timesheetHoursPlugin];
  static indexes = [
    [{mission: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}

/*

// @ivalis

{
  "timesheet": {
    "acronym": "A14554", // ?
    "blacklisted": false, // ?
    "corrections": {
      "id": "a141l000000LcRlAAK",
      "initiatedByIvalis": true,
      "ivalisComment": "Ajout de 10 min à la fin",
      "pending": false,
      "timestamp": "2019-05-10T14:41:55.000+0000"
    },
    "earlyDeparture": false,
    "enrollmentId": "a0R1l000000Fpb5EAC",
    "id": "a0U1l000000hjQ2EAI",
    "level": 1,
    "orderId": "a0K1l000000C0pnEAC",
    "personId": "0031l00000DGSZ4AAP",
    "role": "CT",
    "subsidiary": "FRANCE",
    "timestamp": "2019-05-10T14:24:23.000+0000",
    "validated": false,
    "workHours": {
      "day": 4.93,
      "night": 5.5,
      "total": 10.43
    },
    "workPeriods": [
      {
        "end": "2019-04-30T23:18:00.000",
        "start": "2019-04-30T19:45:00.000"
      },
      {
        "end": "2019-05-01T06:23:00.000",
        "start": "2019-04-30T23:30:00.000"
      }
    ]
  }
}

*/
