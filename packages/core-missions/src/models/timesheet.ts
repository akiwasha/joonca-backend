import {Model, lastModifiedPlugin, schemaIndexesPlugin, collectionDefaultsPlugin, JsonSchema} from '@mgcrea/mongozest';
import {isURL} from 'validator';
import defaultPlugins from './plugins/defaultPlugins';

export const workPeriodSchema: JsonSchema<any> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    startDate: {bsonType: 'date', required: true},
    endDate: {bsonType: 'date', required: true}
    // startTime: {bsonType: 'date', required: true},
    // endTime: {bsonType: 'date', required: true}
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

export default class Timesheet extends Model {
  static modelName = 'Timesheet';
  static schema = {
    worker: {bsonType: 'objectId', ref: 'Worker', required: true},
    mission: {bsonType: 'objectId', ref: 'Mission', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    enrollment: {bsonType: 'objectId', ref: 'Position', required: true},

    isValidated: {bsonType: 'bool', default: false},
    validatedAt: {bsonType: 'date'},
    isBlacklisted: {bsonType: 'bool', default: false},
    // isDraft: {bsonType: 'bool', default: false},
    // isDraft: {bsonType: 'bool', default: false},
    // isDraft: {bsonType: 'bool', default: false},

    // name: {bsonType: 'string', required: true, index: {unique: true}},
    // description: {bsonType: 'string', required: false},
    // category: {bsonType: 'string', required: true},
    // designation: {bsonType: 'string', required: true},
    // skills: {bsonType: 'array', required: true, items: {bsonType: 'string'}},
    // isDraft: {bsonType: 'bool', default: false},
    // picture: {bsonType: 'string', file: true},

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
        wasEarlyDeparture: {bsonType: 'bool', default: false}
        // didMisconduct: {bsonType: 'bool', default: false}
      }
    },

    // Source
    provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
    providerId: {bsonType: 'string', required: false, default: '${_sid}'}
  };
  static plugins = [...defaultPlugins];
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
