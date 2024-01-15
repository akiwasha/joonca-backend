import {GeoPoint, Mission, MissionDateSlot, Place} from '@joonca/typings';
import {JsonSchema} from '@mongozest/core';
import {isMobilePhone, isEmail} from 'validator';
const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

export const emailSchema: JsonSchema<string> = {
  bsonType: 'string',
  pattern: '^.+@.+$',
  validate: [isEmail, 'invalid email']
};

// https://github.com/catamphetamine/libphonenumber-js
export const phoneNumberSchema: JsonSchema<string> = {
  bsonType: 'string',
  pattern: '^(\\+?33|0)\\d{1}\\d{8}$'
  // validate: [isValidMobilePhone, 'invalid phone number']
};

export const mobilePhoneNumberSchema = {
  bsonType: 'string',
  pattern: '^(\\+?33|0)[67]\\d{8}$',
  validate: [isValidMobilePhone, 'invalid phone number']
};

export const geoPointSchema: JsonSchema<GeoPoint> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    type: {bsonType: 'string', required: true, enum: ['Point']},
    coordinates: {
      bsonType: 'array',
      required: true,
      minItems: 2,
      maxItems: 2,
      items: [
        {bsonType: 'double', minimum: -180, maximum: 180}, // longitude
        {bsonType: 'double', minimum: -90, maximum: 90} // latitude
      ]
    },
    interpolated: {bsonType: 'bool', required: false},
    omitted: {bsonType: 'bool', required: false}
  }
};

export const placeSchema: JsonSchema<Place> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    id: {bsonType: 'string', required: false},
    name: {bsonType: 'string', required: false},
    address: {bsonType: 'string', required: false},
    streetNumber: {bsonType: 'string', required: false},
    route: {bsonType: 'string', required: false},
    postalCode: {bsonType: 'string', required: false},
    locality: {bsonType: 'string', required: false},
    country: {bsonType: 'string', required: false},
    location: {...geoPointSchema, required: false},
    provider: {bsonType: 'string', required: false},
    // provider: {bsonType: 'string', required: false, default: 'mapbox'},
    query: {bsonType: 'string', required: false}
  }
};

export const dateSlotSchema: JsonSchema<MissionDateSlot> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    // singleDate: {bsonType: 'boolean', required: true},
    // everyDay: {bsonType: 'boolean', required: true},
    startDate: {bsonType: 'date', required: true},
    endDate: {bsonType: 'date', required: true},
    startTime: {bsonType: 'date', required: true},
    endTime: {bsonType: 'date', required: false},
    weekDays: {bsonType: 'array', required: false, items: {bsonType: 'int'}},
    ofVariableDuration: {bsonType: 'bool', required: false, default: false}, // @deprecated
    estimatedDriftHours: {bsonType: 'double', required: false, default: 0}
  }
};

export const displayCustomerNameSchema: JsonSchema<Mission['displayCustomerName']> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    onMission: {bsonType: 'bool', required: false, default: false},
    onInvoice: {bsonType: 'bool', required: false, default: false}
  },
  required: false
};

// export const addressOrganizationSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     contactName: {bsonType: 'string', required: false},
//     firstLine: {bsonType: 'string', required: true},
//     secondLine: {bsonType: 'string', required: false},
//     thirdLine: {bsonType: 'string', required: false},
//     zipCode: {bsonType: 'string', required: true},
//     city: {bsonType: 'string', required: true},
//     country: {bsonType: 'string', required: true}
//   }
// };

// // Bruce

// export const positionSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     name: {bsonType: 'string', required: true},
//     ogr: {bsonType: 'int', required: false}
//   }
// };

// export const placeSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     location: {...geoPointSchema, required: false},
//     streetNumber: {bsonType: 'string', required: true},
//     streetName: {bsonType: 'string', required: true},
//     postalCode: {bsonType: 'string', required: false},
//     town: {bsonType: 'string', required: false},
//     country: {bsonType: 'string', required: false}
//   }
// };

// export const experienceSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     // type: {bsonType: 'string', required: true, enum: ['internship', 'employment']},
//     organization: {bsonType: 'string', required: true},
//     category: {bsonType: 'string', required: false},
//     designation: {bsonType: 'string', required: false},
//     title: {bsonType: 'string', required: true},
//     location: {bsonType: 'string', required: true},
//     summary: {bsonType: 'string', required: false},
//     startDate: {bsonType: 'date', required: true},
//     endDate: {bsonType: 'date', required: true},
//     isUnderway: {bsonType: 'bool', required: true, default: false}
//   }
// };

// // @TODO degree enum
// export const certificateSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     degree: {bsonType: 'string', required: true},
//     field: {bsonType: 'string', required: true},
//     organization: {bsonType: 'string', required: true},
//     title: {bsonType: 'string', required: true},
//     location: {bsonType: 'string', required: true},
//     summary: {bsonType: 'string', required: false},
//     year: {bsonType: 'int', required: true, minimum: 1900, maximum: 2100}
//   }
// };

// export const licenceYearSchemaType = {bsonType: 'int', minimum: 1900, maximum: 2100};

// export const licencesSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   minProperties: 1,
//   properties: {
//     moto: licenceYearSchemaType,
//     auto: licenceYearSchemaType,
//     truck: licenceYearSchemaType,
//     bus: licenceYearSchemaType
//   }
// };

// export const bankAccountSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     iban: {bsonType: 'string', pattern: '^(FR)([0-9]{2})([0-9]{5})([0-9]{5})([A-Z0-9]{11})([0-9]{2})$', required: true},
//     bic: {bsonType: 'string', pattern: '^([A-Z]{4})(FR)([A-Z]{2})([A-Z]{3})?$', required: true}
//   }
// };

// export const languageLevelSchemaType = {bsonType: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']};

// export const languagesSchema = {
//   bsonType: 'object',
//   additionalProperties: true,
//   // patternProperties: '^[a-z]{2}$',
//   minProperties: 1,
//   properties: {
//     fr: languageLevelSchemaType,
//     en: languageLevelSchemaType
//   }
// };
