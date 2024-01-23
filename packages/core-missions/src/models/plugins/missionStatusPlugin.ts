import {
  Mission,
  MissionClosedStatus,
  MissionOpenStatus,
  MissionStatus,
  MissionStatusHistoryItem
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model, ObjectId, log} from '@mongozest/core';
import createError from 'http-errors';
import {merge} from 'lodash';
import {IS_TEST} from 'src/config/env';

// Status

const MISSION_OPEN_STATUS_ENUM: Array<MissionOpenStatus> = [
  'incompletedraft', // mission en brouillon incomplet (saisie non terminée)
  'draft', // mission en brouillon
  'published', // mission publiée
  'scheduled', // mission programmée
  'started', // mission démarrée
  'elapsed' // mission écoulée
];
const MISSION_CLOSED_STATUS_ENUM: Array<MissionClosedStatus> = [
  'cancelled', // mission annulée manuellement par le client
  'terminated', // mission annulée automatiquement
  'ended' // mission terminée
];

export const MISSION_STATUS_ENUM: Array<MissionStatus> = [...MISSION_OPEN_STATUS_ENUM, ...MISSION_CLOSED_STATUS_ENUM];
export const MISSION_DEFAULT_STATUS: MissionStatus = 'incompletedraft';

export const missionStatusHistoryItemSchema: JsonSchema<MissionStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: MISSION_STATUS_ENUM},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User', required: true}
  }
};

// Actual plugin schema

export interface MissionSchemaStatusProps {
  status: MissionStatus;
  statusDate: Date;
  statusHistory: Array<MissionStatusHistoryItem>;
  isIncompleteDraft: boolean;
  isDraft: boolean;
  isPublished: boolean;
  publishedAt: Date;
  isScheduled: boolean;
  scheduledAt: Date;
  isClosed: boolean;
}

const schemaProps: JsonSchemaProperties<MissionSchemaStatusProps> = {
  status: {bsonType: 'string', required: true, enum: MISSION_STATUS_ENUM, default: MISSION_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusHistory: {bsonType: 'array', required: true, items: missionStatusHistoryItemSchema, default: []},
  // Pseudo-Virtuals
  isIncompleteDraft: {bsonType: 'bool', default: true},
  isDraft: {bsonType: 'bool', default: false},
  isPublished: {bsonType: 'bool', default: false}, // visible on the main website
  publishedAt: {bsonType: 'date'}, // visible on the main website
  // isFullfilled: {bsonType: 'bool', default: true}, // ready to be scheduled
  isScheduled: {bsonType: 'bool', default: false}, // visible on the main website
  scheduledAt: {bsonType: 'date'}, // visible on the main website
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export const missionStatusPlugin = (model: Model<Mission>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: MissionStatus) => {
    switch (status) {
      case 'incompletedraft': {
        return {isIncompleteDraft: true, isDraft: false, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'draft': {
        return {isIncompleteDraft: false, isDraft: true, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'published': {
        return {
          isIncompleteDraft: false,
          isDraft: false,
          isPublished: true,
          publishedAt: new Date(),
          isClosed: false,
          isScheduled: false
        };
      }
      case 'scheduled': {
        return {
          isIncompleteDraft: false,
          isDraft: false,
          isPublished: true,
          scheduledAt: new Date(),
          isClosed: false,
          isScheduled: true
        };
      }
      case 'started': {
        return {isIncompleteDraft: false, isDraft: false, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'elapsed': {
        return {isIncompleteDraft: false, isDraft: false, isPublished: false, isClosed: false, isScheduled: false};
      }
      case 'terminated':
      case 'cancelled':
      case 'aborted':
      case 'ended': {
        return {isIncompleteDraft: false, isDraft: false, isPublished: false, isClosed: true, isScheduled: false};
      }
      default:
        throw createError(501, `Unhandled mission status="${status}"`);
    }
  };

  // React to status
  model.pre('insert', async (_operation, doc) => {
    const {status = MISSION_DEFAULT_STATUS, statusDate = new Date(), createdBy} = doc;
    Object.assign(doc, {...getVirtualsForStatus(status), statusDate});
    // Relax createdBy constraint during tests
    const user = IS_TEST && !createdBy ? new ObjectId() : createdBy!;
    doc.statusHistory = [{status, date: statusDate, user}];
  });

  // React to status updates
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set) {
      const projection = MISSION_REQUIRED_FIELDS.reduce(
        (obj, field) => {
          obj[field] = 1;
          return obj;
        },
        {status: 1} as {[key: string]: number}
      );
      const doc = await model.findOne(_filter, {
        projection
      });
      if (update.$set.status) {
        if (!doc || update.$set.status === doc.status) {
          return;
        }
        const {status, statusDate = new Date(), updatedBy} = update.$set;
        Object.assign(update.$set, {...getVirtualsForStatus(status), statusDate});
        if (!update.$push) {
          update.$push = {};
        }
        update.$push.statusHistory = {status, date: statusDate, user: updatedBy!};
      } else {
        if (!doc) {
          return;
        }
        if (doc.status === 'incompletedraft') {
          if (isIncompleteMissionDraftNowCompleted(doc, update.$set)) {
            const newStatus = 'draft';
            const statusDate = new Date();
            const {updatedBy} = update.$set;
            Object.assign(update.$set, {...getVirtualsForStatus(newStatus), status: newStatus, statusDate});
            if (!update.$push) {
              update.$push = {};
            }
            update.$push.statusHistory = {status: newStatus, date: statusDate, user: updatedBy!};
          }
        }
      }
    }
  });
};

export const isIncompleteMissionDraftNowCompleted = (
  document: Partial<Mission>,
  update?: Partial<Mission>
): boolean => {
  const mergedMission = merge({}, document, update);
  const requiredFields = MISSION_REQUIRED_FIELDS.filter((field) => mergedMission[field] === undefined);
  const isDateSlotsEmpty = mergedMission.dateSlots?.length === 0;
  return requiredFields.length === 0 && !isDateSlotsEmpty;
};

const MISSION_REQUIRED_FIELDS = [
  'headCount',
  'position',
  'experienceLevel',
  'educationLevel',
  'languageLevels',
  'salary',
  'salaryType',
  'dateSlots',
  'organization',
  'provider',
  'enrollmentDeadlineHours',
  'meetingTimeMinutes',
  'supportEmail',
  'visibility'
];
