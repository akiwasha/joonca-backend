import {Model, JsonSchema, Schema, ObjectId} from '@mgcrea/mongozest';
import defaultPlugins from './plugins/defaultPlugins';
import timesheetStatusPlugin, {TimesheetStatusProps} from './plugins/timesheetStatusPlugin';
import {CreatedByPluginProps} from '@mgcrea/mongozest/src/plugins/createdByPlugin';
import timesheetLifecycleBehavior from './plugins/timesheetLifecycleBehavior';

export const workPeriodSchema: JsonSchema<any> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    startDate: {bsonType: 'date', required: true}, // utc!
    endDate: {bsonType: 'date', required: true} // utc!
  }
};

export const correctionSchema: JsonSchema<any> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    isPending: {bsonType: 'bool', default: false},
    createdAt: {bsonType: 'date', required: true},
    source: {bsonType: 'string', required: true, enum: ['worker', 'joonca', 'ivalis']},
    comment: {bsonType: 'string', required: true}
  }
};

export interface Timesheet extends TimesheetStatusProps, CreatedByPluginProps {
  _id?: ObjectId;

  enrollment: ObjectId;
  mission: ObjectId;
  organization: ObjectId;
  position: ObjectId;
  user: ObjectId;
  worker: ObjectId;

  isValidated: boolean;
  validatedAt: Date;

  workHours: {
    day: number;
    night: number;
    total: number;
  };

  workPeriods: Array<any>;
  correctedWorkPeriods: Array<any>;
  workBlames: {
    wasLateArrival: boolean;
    wasEarlyDeparture: boolean;
    wasBlacklisted: boolean;
  };
  correction: {
    workPeriods: Array<any>;
    comment: string;
    role: 'worker' | 'client';
    status: 'created' | 'validated' | 'corrected' | 'denied';
    date: Date;
  };

  provider: 'joonca' | 'ivalis';
  providerId: string;
}

const schema: Schema<Timesheet> = {
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},

  isValidated: {bsonType: 'bool', default: false},
  validatedAt: {bsonType: 'date'},

  workHours: {
    bsonType: 'object',
    additionalProperties: false,
    properties: {
      day: {bsonType: 'decimal', required: true},
      night: {bsonType: 'decimal', required: true},
      total: {bsonType: 'decimal', required: true}
    }
  },
  workPeriods: {
    bsonType: 'array',
    required: true,
    minItems: 1,
    items: workPeriodSchema
  },
  workBlames: {
    bsonType: 'object',
    additionalProperties: false,
    properties: {
      wasLateArrival: {bsonType: 'bool', default: false},
      wasEarlyDeparture: {bsonType: 'bool', default: false},
      wasBlacklisted: {bsonType: 'bool', default: false}
    }
  },

  correction: {
    bsonType: 'object',
    additionalProperties: false,
    properties: {
      workPeriods: {
        bsonType: 'array',
        required: true,
        minItems: 1,
        items: workPeriodSchema
      },
      role: {bsonType: 'string', required: true, enum: ['worker', 'client']},
      status: {
        bsonType: 'string',
        required: true,
        enum: ['created', 'corrected', 'validated', 'denied'],
        default: 'created'
      },
      comment: {bsonType: 'string', required: false},
      date: {bsonType: 'date'}
    }
  },

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class TimesheetModel extends Model {
  static modelName = 'Timesheet';
  static schema = schema;
  static plugins = [...defaultPlugins, timesheetStatusPlugin, timesheetLifecycleBehavior];
  static indexes = [[{mission: 1, worker: 1}, {unique: true}], [{provider: 1, providerId: 1}, {unique: true}]];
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
