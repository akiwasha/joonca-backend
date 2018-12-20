// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model} from '@mgcrea/mongozest';
import {isEmail, isMobilePhone, isISO31661Alpha3, isURL} from 'validator';
import {phoneNumberSchema, dateSlotSchema, placeSchema} from './schemas';
import missionDatesPlugin from './plugins/missionDatesPlugin';
import {schemas as userSchemas} from '@joonca/core-users';

const {languagesSchema} = userSchemas;

import defaultPlugins from './plugins/defaultPlugins';

const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

// @TODO move-me to standalone package
export default class Mission extends Model {
  static modelName = 'Mission';
  static schema = {
    // Positions
    headCount: {bsonType: 'int', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    positionDetails: {bsonType: 'string'},
    // category: {bsonType: 'string', required: true},
    // designation: {bsonType: 'string', required: true},
    // - experience
    experienceLevel: {bsonType: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']},
    educationDegree: {bsonType: 'string'},
    languages: languagesSchema,
    // - salary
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

    // Places
    place: {...placeSchema, required: true},
    placeDetails: {bsonType: 'string'},

    // Infos
    organization: {bsonType: 'objectId', ref: 'Organization', required: true},
    title: {bsonType: 'string', required: false},
    information: {bsonType: 'string', required: false},
    contactNumber: phoneNumberSchema,
    isDraft: {bsonType: 'bool', default: false},
    picture: {bsonType: 'string', file: true}
  };
  static plugins = [missionDatesPlugin, ...defaultPlugins];
}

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
