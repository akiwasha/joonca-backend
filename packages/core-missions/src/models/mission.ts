// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model} from '@mgcrea/mongozest';
import {phoneNumberSchema, dateSlotSchema, placeSchema} from './schemas';
import missionApplicationBehavior from './plugins/missionApplicationBehavior';
import missionLifecycleBehavior from './plugins/missionLifecycleBehavior';
import missionDatesPlugin from './plugins/missionDatesPlugin';
import defaultPlugins from './plugins/defaultPlugins';
import {schemas as userSchemas} from '@joonca/core-users';

const {languagesSchema} = userSchemas;

const MISSION_OPEN_STATUS_ENUM = [
  'draft', // brouillon
  'published', // publiée
  // 'fullfilled', // complète
  'scheduled', // programmée
  'started' // démarrée
];
const MISSION_CLOSED_STATUS_ENUM = [
  'withdrawn', // annulation avant schedule
  'terminated', // annulation automatique
  'aborted', // annulation après schedule
  'ended' // mission terminée
];
const MISSION_STATUS_ENUM = [...MISSION_OPEN_STATUS_ENUM, ...MISSION_CLOSED_STATUS_ENUM];

// draft / not-draft
// published / not-published
// fullfilled / not-fullfilled

const missionStatusSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: MISSION_STATUS_ENUM},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

// createModel(schema, {plugins, indexes, virtuals})
// new Schema() en back avec le traversing and co

// @TODO move-me to standalone package
export default class Mission extends Model {
  static modelName = 'Mission';
  static schema = {
    // Position
    headCount: {bsonType: 'int', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    positionDetails: {bsonType: 'string'},
    // category: {bsonType: 'string', required: true},
    // designation: {bsonType: 'string', required: true},
    // - Experience
    experienceLevel: {bsonType: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], default: 'A1'},
    // educationDegree: {bsonType: 'string', enum: ['NXP', 'BEP', 'BAC', 'BTS', 'LCG', 'MSG'], default: 'NXP'},
    educationLevel: {bsonType: 'string', enum: ['L6', 'L5', 'L4', 'L3', 'L2', 'L1'], default: 'L6'},
    languageLevels: languagesSchema,
    // - Salary
    salary: {bsonType: 'decimal', required: true},
    salaryType: {bsonType: 'string', required: true, enum: ['hourly', 'monthly', 'yearly']},

    // Dates
    dateSlots: {
      bsonType: 'array',
      required: true,
      minItems: 1,
      maxItems: 9,
      items: dateSlotSchema
    },
    scheduleDetails: {bsonType: 'string'},
    enrollmentDeadline: {bsonType: 'date', required: false},
    // scheduleVirtuals

    // Places
    place: {...placeSchema, required: true},
    placeDetails: {bsonType: 'string'},
    placePublicName: {bsonType: 'string'},
    placePrivacy: {bsonType: 'string', required: true, enum: ['public', 'private'], default: 'private'},

    // Infos
    organization: {bsonType: 'objectId', ref: 'Organization', required: true},
    internalReference: {bsonType: 'string', required: false},
    privateDetails: {bsonType: 'string', required: false},
    publicDetails: {bsonType: 'string', required: false},
    contactNumber: phoneNumberSchema,
    // picture: {bsonType: 'string', file: true},

    // Status
    status: {bsonType: 'string', required: true, enum: MISSION_STATUS_ENUM, default: 'draft'},
    statusHistory: {bsonType: 'array', required: true, items: missionStatusSchema, default: []},
    // Virtuals @TODO
    isDraft: {bsonType: 'bool', default: true},
    isPublished: {bsonType: 'bool', default: false}, // visible on the main website
    // isFullfilled: {bsonType: 'bool', default: true}, // ready to be scheduled
    isScheduled: {bsonType: 'bool', default: false}, // visible on the main website
    isClosed: {bsonType: 'bool', default: false}, // no more status changes allowed
    // isOpen: {bsonType: 'bool'},

    // Source
    provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
    providerId: {bsonType: 'string', required: false, default: '${_sid}'}
  };
  static plugins = [missionDatesPlugin, missionApplicationBehavior, missionLifecycleBehavior, ...defaultPlugins];
  static indexes = [[{provider: 1, providerId: 1}, {unique: true}]];
}

/*
personSchema.virtual('fullName').
  get(function() { return this.name.first + ' ' + this.name.last; }).
  set(function(v) {
    this.name.first = v.substr(0, v.indexOf(' '));
    this.name.last = v.substr(v.indexOf(' ') + 1);
  });
*/

/*
data: "/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAA"
fileName: "IMG_0001.JPG"
fileSize: 6209998
height: 2848
isVertical: false
latitude: 38.0374445
longitude: -122.80317833333334
origURL: "assets-library://asset/asset.JPG?id=106E99A1-4F6A-45A2-B320-B0AD4A8E8473&ext=JPG"
timestamp: "2011-03-13T00:17:25Z"
uri: "file:///Users/olivier/Library/Developer/CoreSimulator/Devices/2DB82042-BD95-4EB3-A17B-BE43EE71C4F6/data/Containers/Data/Application/838BC54D-6FEB-496D-A695-3A72CECF3174/Documents/images/A6D2583C-B3EC-405D-A193-1E92EE74D24E.jpg"
width: 4288
*/

/*
{
  "order": {
    "id": "string",
    "idValis": "string",
    "idExternal": "string",
    "hrProviderId": "string",
    "subsidiary": "AUSTRIA",
    "status": "pending",
    "mission": {
      "id": "string",
      "idValis": "string",
      "subProject": {
        "id": "string",
        "idValis": "string",
        "project": {
          "id": "string",
          "idValis": "string",
          "store": {
            "brand": "string",
            "name": "string",
            "reference": "string"
          }
        },
        "date": "string"
      },
      "description": {
        "shortDescription": "string",
        "longDescription": "string",
        "publicDetails": "string",
        "privateDetails": "string"
      },
      "location": {
        "address": {
          "street": "string",
          "postalCode": "string",
          "city": "string",
          "state": "string",
          "country": "string"
        },
        "comment": "string"
      },
      "schedule": {
        "meetingTime": "2018-11-26T15:12:14.557Z",
        "startTime": "2018-11-26T15:12:14.557Z",
        "endTime": "2018-11-26T15:12:14.557Z",
        "estimatedDuration": 0
      }
    },
    "request": {
      "numberPersons": 0,
      "additionalPersons": 0,
      "enrollmentDeadline": "2018-11-26T15:12:14.557Z",
      "profile": "string", // ?
      "role": "string", // ?
      "level": "string", // ?
      "maxHourlyRate": 0,
      "comment": "string"
    },
    "timestamp": "2018-11-26T15:12:14.557Z"
  }
}
*/

/*
{
  "objectId": "CTkLsAOFEc",

  "level": [60, 99],
  "startingAt": {
    "__type": "Date",
    "iso": "2018-09-13T00:00:00.000Z"
  },
  "week": [true, true, true, true, true, false, false],
  "education": [{
    "degree": "OTHER",
    "required": false,
    "fieldName_fr": null
  }, {
    "degree": "OTHER",
    "required": false,
    "fieldName_fr": null
  }],
  "stagesCount": {
    "FRFlIutLew": 0,
    "1LVZIPXn5X": 1,
    "gAadEckpjn": 0,
    "PYF9b0ev0p": 0,
    "CtmiWniWVt": 0
  },
  "title": "Responsable d'affaires en industrie",
  "imageId": "Transit",
  "place": {...},
  // "placeLocation": {
  //   "__type": "GeoPoint",
  //   "latitude": 48.671873,
  //   "longitude": -0.09501699999999999
  // },
  "placeArea": "FRA-61",
  "placeDescription": "Cette mission aura lieu à Avoine (61150).",
  "category": "CDI",
  "levelDescription": "Expérience exigée de 5 ans",
  "endingAt": null,
  "dateCaption": "Indéfinie",
  "dateDescription": "La mission commence le 13/09/2018.",
  "income": 4166.28,
  "incomeCaption": "27.47 € / h",
  "wage": 27.47,
  "incomeDescription": "Votre salaire sera d'environ 27.47 € brut par heure",
  "timeDescription": "35H Horaires normaux.",
  "educationDescription": ".\n.",
  "information": "Le Pole Nucléaire recherche un Responsable d'Affaires multi sites (Plaque COVAL)\n\n\nPlus précisément, vous: \n\n- Assurerez le suivi de la réalisation des projets à la fois d'un point de vue technique, financier, contractuel et commercial. \n\n- Managerez les équipes travaux en interne et des sous-traitants.\n\n- Serez le garant de la qualité et de la sécurité des réalisations.\n\n - Développerez l'activité auprès de nos clients.",
  "client": {
    "__type": "Pointer",
    "className": "_User",
    "objectId": "2yLioKkhmr"
  },
  "organization": {},
  "position": {},
  "applicationsCount": 1,
  "assignmentsCount": 1,
  "candidaciesCount": 1,
  "clientStatus": "recruitment",
  "closed": false,
  "draft": false,
  "masterStatus": "pending",
  "prospect": true,
  "semanticTitle": "responsable-d-affaires-en-industrie",
  "solved": true,
  "source": "Pôle emploi",
  "sourceCode": "076SYKG",
  "step": 0,
  "placeTown": "Avoine",
  "feature": {
    "__type": "Pointer",
    "className": "Feature",
    "objectId": "1iG95Dc1JB"
  },
  "job": {
    "__type": "Pointer",
    "className": "Job",
    "objectId": "3sToDT90Sx"
  },
  "accounting": {
    "__type": "Pointer",
    "className": "Accounting",
    "objectId": "gf1zAUGIMs"
  },
  "createdAt": "2018-08-31T02:07:56.734Z",
  "updatedAt": "2018-09-14T01:01:26.952Z",
  "tags": ["ctklsaofec", "gf1zaugims", "2yliokkhmr", "6wt0oqtytt", "fi53g0soc1", "qz6lots0m2", "responsable", "d", "affaires", "en", "industrie", "recruitment", "pending", "avoine"],
  "stagesCount_1LVZIPXn5X": 1,
  "__type": "Object",
  "className": "Mission"
}
*/
