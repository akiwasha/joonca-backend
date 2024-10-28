// https://github.com/hapijs/joi/blob/v13.7.0/API.md

import {languagesSchema} from '@joonca/core-users/src/models/schemas';
import {Mission} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {MISSION_DEFAULTS} from './defaults';
import {
  defaultPlugins,
  missionApplicationBehavior,
  missionCustomerPlugin,
  missionCustomerDataPlugin,
  missionDatesPlugin,
  missionInvoiceExtraLinesPlugin,
  missionLifecycleBehavior,
  missionLocationPlugin,
  missionStatusPlugin
} from './plugins';
import {missionPositionPlugin} from './plugins/missionPositionPlugin';
import {dateSlotSchema, displayCustomerSchema, emailSchema, phoneNumberSchema, placeSchema} from './schemas';

const schema: Schema<Mission> = {
  // Position
  headCount: {bsonType: 'int', required: true},
  designation: {bsonType: 'string'},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  positionDetails: {bsonType: 'string'},
  // Customer
  isPerformedForCustomer: {bsonType: 'bool', required: false, default: false},
  customer: {bsonType: 'objectId', ref: 'Customer', required: false},
  displayCustomer: displayCustomerSchema,
  // - Experience
  experienceLevel: {
    bsonType: 'string',
    enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
    required: true,
    default: MISSION_DEFAULTS.experienceLevel
  },
  // educationDegree: {bsonType: 'string', enum: ['NXP', 'BEP', 'BAC', 'BTS', 'LCG', 'MSG'], default: 'NXP'},
  educationLevel: {
    bsonType: 'string',
    enum: ['L6', 'L5', 'L4', 'L3', 'L2', 'L1'],
    required: true,
    default: MISSION_DEFAULTS.educationLevel
  },
  languageLevels: languagesSchema,
  // - Salary
  salary: {bsonType: 'decimal', required: true},
  salaryType: {
    bsonType: 'string',
    enum: ['flat', 'hourly', 'daily', 'monthly'],
    required: true,
    default: 'hourly'
  },
  invoiceExtraLines: {bsonType: 'array', items: {bsonType: 'object'}, required: false, default: []},

  // Dates
  dateSlots: {
    bsonType: 'array',
    required: false,
    // minItems: 1,
    maxItems: 99,
    items: dateSlotSchema
  },
  scheduleDetails: {bsonType: 'string'},

  // Place
  channel: {bsonType: 'string', enum: ['onSite', 'hybrid', 'remote'], required: false},
  meetingUrl: {bsonType: 'string', required: false},
  isRemote: {bsonType: 'bool', required: false, default: false},
  isLocationApproximate: {bsonType: 'bool', required: false, default: false},
  locationApproximateDetails: {bsonType: 'string', required: false},
  place: {...placeSchema, required: false},
  placeDetails: {bsonType: 'string', required: false},
  placePublicName: {bsonType: 'string', required: false},
  placePrivacy: {bsonType: 'string', enum: ['public', 'private'], required: false},

  // Infos
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  internalTitle: {bsonType: 'string', required: false},
  internalReference: {bsonType: 'string', required: false},
  internalDetails: {bsonType: 'string', required: false},
  privateDetails: {bsonType: 'string', required: false},
  publicDetails: {bsonType: 'string', required: false},
  visibility: {
    bsonType: 'string',
    enum: ['public', 'protected', 'private'],
    required: false,
    default: 'public'
  },
  // Contact
  supportEmail: emailSchema,
  supportPhoneNumber: phoneNumberSchema,
  // contactNumber: {bsonType: 'string', required: false}, // deprecated
  // picture: {bsonType: 'string', file: true},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'},

  // Skills
  basicActivities: {bsonType: 'array', items: {bsonType: 'string'}, required: false, default: []},
  specificActivities: {bsonType: 'array', items: {bsonType: 'string'}, required: false, default: []},
  basicSkills: {bsonType: 'array', items: {bsonType: 'string'}, required: false, default: []},
  specificSkills: {bsonType: 'array', items: {bsonType: 'string'}, required: false, default: []},

  // Planning
  planningColor: {bsonType: 'string', required: false},

  // Nomenclature monMartin
  nomenclature: {bsonType: 'string', required: false}
};

const plugins = [
  missionDatesPlugin,
  missionStatusPlugin,
  missionPositionPlugin,
  missionApplicationBehavior,
  missionLifecycleBehavior,
  missionLocationPlugin,
  missionInvoiceExtraLinesPlugin,
  missionCustomerPlugin,
  missionCustomerDataPlugin,
  ...defaultPlugins
];

// export default createModel('Mission', {schema, plugins, indexes});
// @TODO move-me to standalone package
export default class MissionModel extends Model<Mission> {
  static modelName = 'Mission';
  static schema = schema;
  static plugins = plugins;
  static indexes = [[{provider: 1, providerId: 1}, {unique: true}], [{isPublished: 1, enrollmentDeadline: 1}]];
}
