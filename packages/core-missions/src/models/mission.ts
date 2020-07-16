// https://github.com/hapijs/joi/blob/v13.7.0/API.md

import {Model, Schema, ObjectId} from '@mongozest/core';
import missionApplicationBehavior from './plugins/missionApplicationBehavior';
import missionLifecycleBehavior from './plugins/missionLifecycleBehavior';
import missionDatesPlugin, {MissionSchemaDatesProps} from './plugins/missionDatesPlugin';
import missionStatusPlugin, {MissionSchemaStatusProps} from './plugins/missionStatusPlugin';
import defaultPlugins from './plugins/defaultPlugins';
import {phoneNumberSchema, dateSlotSchema, DateSlot, placeSchema, Place, emailSchema} from './schemas';
import {languagesSchema, LanguageLevels, ExperienceLevel, EducationLevel} from '@joonca/core-users/src/models/schemas';
import {CreatedByPluginProps} from '@mgcrea/mongozest/src/plugins/createdByPlugin';

// createModel(schema, {plugins, indexes, virtuals})
// new Schema() en back avec le traversing and co

export interface MissionSchema extends MissionSchemaDatesProps, MissionSchemaStatusProps, CreatedByPluginProps {
  _id?: ObjectId;
  // Position
  headCount: number;
  position: ObjectId;
  positionDetails?: string;
  // - Experience
  experienceLevel: ExperienceLevel;
  educationLevel: EducationLevel;
  languageLevels: LanguageLevels;
  // - Salary
  salary: number;
  salaryType: 'hourly' | 'monthly' | 'yearly';

  // Dates
  dateSlots: Array<DateSlot>;
  scheduleDetails?: string;
  enrollmentDeadlineHours: number;
  meetingTimeMinutes: number;

  // Place
  place: Place;
  placeDetails?: string;
  placePublicName: string;
  placePrivacy: 'public' | 'private';

  // Infos
  organization: ObjectId;
  internalTitle?: string;
  internalReference?: string;
  internalDetails?: string;
  privateDetails?: string;
  publicDetails?: string;
  // Contact
  supportEmail?: string;
  supportPhoneNumber?: string;
  // Providers
  provider: 'joonca' | 'ivalis';
  providerId: string;

  // Skills
  basicActivities?: string[];
  specificActivities?: string[];
  basicSkills?: string[];
  specificSkills?: string[];
}

export const MISSION_DEFAULTS = {
  experienceLevel: 'A1',
  educationLevel: 'L6',
  enrollmentDeadlineHours: 2,
  meetingTimeMinutes: 15
};

const schema: Schema<MissionSchema> = {
  // Position
  headCount: {bsonType: 'int', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  positionDetails: {bsonType: 'string'},
  // category: {bsonType: 'string', required: true},
  // designation: {bsonType: 'string', required: true},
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
  salaryType: {bsonType: 'string', enum: ['hourly', 'monthly', 'yearly'], required: true, default: 'hourly'},

  // Dates
  dateSlots: {
    bsonType: 'array',
    required: true,
    minItems: 1,
    maxItems: 9,
    items: dateSlotSchema
  },
  scheduleDetails: {bsonType: 'string'},
  enrollmentDeadlineHours: {bsonType: 'int', required: true, default: MISSION_DEFAULTS.enrollmentDeadlineHours},
  meetingTimeMinutes: {bsonType: 'int', required: true, default: MISSION_DEFAULTS.meetingTimeMinutes},

  // Place
  place: {...placeSchema, required: true},
  placeDetails: {bsonType: 'string'},
  placePublicName: {bsonType: 'string'},
  placePrivacy: {bsonType: 'string', enum: ['public', 'private'], required: true, default: 'private'},

  // Infos
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  internalTitle: {bsonType: 'string', required: false},
  internalReference: {bsonType: 'string', required: false},
  internalDetails: {bsonType: 'string', required: false},
  privateDetails: {bsonType: 'string', required: false},
  publicDetails: {bsonType: 'string', required: false},
  // Contact
  supportEmail: emailSchema,
  supportPhoneNumber: phoneNumberSchema,
  // contactNumber: {bsonType: 'string', required: false}, // deprecated
  // picture: {bsonType: 'string', file: true},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'},

  // Skills
  basicActivities: {bsonType: 'array', items: {type: 'string'}, required: false, default: []},
  specificActivities: {bsonType: 'array', items: {type: 'string'}, required: false, default: []},
  basicSkills: {bsonType: 'array', items: {type: 'string'}, required: false, default: []},
  specificSkills: {bsonType: 'array', items: {type: 'string'}, required: false, default: []}
};

// export default createModel('Mission', {schema, plugins, indexes});
// @TODO move-me to standalone package
export default class Mission extends Model<MissionSchema> {
  static modelName = 'Mission';
  static schema = schema;
  static plugins = [
    missionDatesPlugin,
    missionStatusPlugin,
    missionApplicationBehavior,
    missionLifecycleBehavior,
    ...defaultPlugins
  ];
  static indexes = [[{provider: 1, providerId: 1}, {unique: true}], [{isPublished: 1, enrollmentDeadline: 1}]];
}
