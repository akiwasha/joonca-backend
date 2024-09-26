import {JsonSchema} from '@mongozest/core';
import {LanguageLevels} from '@joonca/typings';

export type GeoPoint = {
  type: 'Point';
  coordinates: [number, number];
};

// @see https://docs.mapbox.com/api/search/#forward-geocoding
export const geoPointSchema = {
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
        {bsonType: 'decimal', minimum: -180, maximum: 180}, // longitude
        {bsonType: 'decimal', minimum: -90, maximum: 90} // latitude
      ]
    },
    interpolated: {bsonType: 'bool', required: false},
    omitted: {bsonType: 'bool', required: false}
  }
};

export type Place = {
  name: string;
  streetNumber: string;
  route: string;
  postalCode: string;
  locality: string;
  country: string;
  location: GeoPoint;
};

export const placeSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string', required: true},
    streetNumber: {bsonType: 'string', required: false},
    route: {bsonType: 'string', required: false},
    postalCode: {bsonType: 'string', required: true},
    locality: {bsonType: 'string', required: true},
    country: {bsonType: 'string', required: true},
    location: {...geoPointSchema, required: true}
  }
};

export const addressSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    contactName: {bsonType: 'string', required: false},
    firstLine: {bsonType: 'string', required: true},
    secondLine: {bsonType: 'string', required: false},
    thirdLine: {bsonType: 'string', required: false},
    postalCode: {bsonType: 'string', required: true},
    locality: {bsonType: 'string', required: true},
    country: {bsonType: 'string', required: true}
  }
};

// Bruce

export const positionSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string', required: true},
    ogr: {bsonType: 'int', required: false}
  }
};

export type WorkerExperience = {
  organization: string;
  category?: string;
  designation?: string;
  title: string;
  location: string;
  summary: string;
  startDate: string | Date;
  endDate: string | Date;
  isUnderway: false;
};

export const experienceSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    // type: {bsonType: 'string', required: true, enum: ['internship', 'employment']},
    organization: {bsonType: 'string', required: true},
    category: {bsonType: 'string', required: false},
    designation: {bsonType: 'string', required: false},
    title: {bsonType: 'string', required: true},
    location: {bsonType: 'string', required: true},
    summary: {bsonType: 'string', required: false},
    startDate: {bsonType: 'date', required: true},
    endDate: {bsonType: 'date', required: true},
    isUnderway: {bsonType: 'bool', required: false}
  }
};

export type WorkerCertificate = {
  degree?: string;
  field?: string;
  organization: string;
  title: string;
  location: string;
  summary: string;
  year: number;
};

// @TODO degree enum
export const certificateSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    level: {bsonType: 'string', required: false, enum: ['L6', 'L5', 'L4', 'L3', 'L2', 'L1']},
    // degree: {bsonType: 'string', required: false},
    // field: {bsonType: 'string', required: false},
    location: {bsonType: 'string', required: true},
    organization: {bsonType: 'string', required: true},
    summary: {bsonType: 'string', required: false},
    title: {bsonType: 'string', required: false},
    year: {bsonType: 'int', required: true, minimum: 1900, maximum: 2100}
  }
};

export const licenceYearSchemaType = {bsonType: 'int', minimum: 1900, maximum: 2100};

export const licensesSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    moto: licenceYearSchemaType,
    auto: licenceYearSchemaType,
    truck: licenceYearSchemaType,
    bus: licenceYearSchemaType
  }
};

// const EDUCATION_LEVELS = ['L6', 'L5', 'L4', 'L3', 'L2', 'L1'];
// export type EducationLevel = 'L6' | 'L5' | 'L4' | 'L3' | 'L2' | 'L1';
// export type ExperienceLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
// export type LanguageLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
// export type LanguageLevels = {[s: string]: LanguageLevel};

export const languageLevelSchemaType = {bsonType: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']};

export const languagesSchema: JsonSchema<LanguageLevels> = {
  bsonType: 'object',
  additionalProperties: true,
  // patternProperties: '^[a-z]{2}$',
  // minProperties: 0,
  properties: {
    fr: languageLevelSchemaType,
    en: languageLevelSchemaType
  }
};

export const weekdaySlotsSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    mondayMorning: {bsonType: 'bool', required: true},
    mondayAfternoon: {bsonType: 'bool', required: true},
    mondayEvening: {bsonType: 'bool', required: true},
    mondayNight: {bsonType: 'bool', required: true},
    tuesdayMorning: {bsonType: 'bool', required: true},
    tuesdayAfternoon: {bsonType: 'bool', required: true},
    tuesdayEvening: {bsonType: 'bool', required: true},
    tuesdayNight: {bsonType: 'bool', required: true},
    wednesdayMorning: {bsonType: 'bool', required: true},
    wednesdayAfternoon: {bsonType: 'bool', required: true},
    wednesdayEvening: {bsonType: 'bool', required: true},
    wednesdayNight: {bsonType: 'bool', required: true},
    thursdayMorning: {bsonType: 'bool', required: true},
    thursdayAfternoon: {bsonType: 'bool', required: true},
    thursdayEvening: {bsonType: 'bool', required: true},
    thursdayNight: {bsonType: 'bool', required: true},
    fridayMorning: {bsonType: 'bool', required: true},
    fridayAfternoon: {bsonType: 'bool', required: true},
    fridayEvening: {bsonType: 'bool', required: true},
    fridayNight: {bsonType: 'bool', required: true},
    saturdayMorning: {bsonType: 'bool', required: true},
    saturdayAfternoon: {bsonType: 'bool', required: true},
    saturdayEvening: {bsonType: 'bool', required: true},
    saturdayNight: {bsonType: 'bool', required: true},
    sundayMorning: {bsonType: 'bool', required: true},
    sundayAfternoon: {bsonType: 'bool', required: true},
    sundayEvening: {bsonType: 'bool', required: true},
    sundayNight: {bsonType: 'bool', required: true}
  }
};

// @NOTE Adding any default would trigger the required error for the object
export const legalEntitySchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string'},
    form: {bsonType: 'string'},
    // form: {bsonType: 'string', enum: ['CFE', 'AE', 'EI', 'EURL', 'SA', 'SARL', 'SAS', 'SASU']},
    formCode: {bsonType: 'string'},
    sector: {bsonType: 'string'},
    // country: {bsonType: 'string', minLength: 3, maxLength: 3, validate: [isISO31661Alpha3, 'invalid nationality']},
    number: {bsonType: 'string', pattern: '^[0-9]{14}$', required: true},
    numberDate: {bsonType: 'date', required: false},
    registrationDate: {bsonType: 'date'},
    shareCapitalCents: {bsonType: 'long'},
    isVerified: {bsonType: 'bool'},
    verificationDate: {bsonType: 'date', required: false},
    verificationStatus: {bsonType: 'string', enum: ['pending', 'success', 'failure']},
    verificationError: {
      bsonType: 'string',
      enum: [
        '',
        'INSEE_API_ERROR',
        'PAPPERS_API_ERROR',
        'INACTIVE_COMPANY',
        'INVALID_COMPANY_CATEGORY',
        'LEGAL_NAME_MISMATCH',
        'INVALID_LEGAL_NAME',
        'MANUAL_INVALIDATION'
      ]
    },
    vatCollector: {bsonType: 'bool'},
    vatNumber: {bsonType: 'string', required: false},
    shareCapital: {bsonType: 'string', required: false} // @TODO virtual
  }
};

export const legalIdentitySchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    document: {
      bsonType: 'object',
      additionalProperties: false,
      properties: {
        type: {bsonType: 'string', enum: ['idCard', 'passport', 'residencePermit']},
        recto: {bsonType: 'string', file: true},
        verso: {bsonType: 'string', file: true, required: false}
      }
    },
    documentDate: {bsonType: 'date', required: false},
    isVerified: {bsonType: 'bool'},
    verificationDate: {bsonType: 'date', required: false},
    verificationStatus: {bsonType: 'string', enum: ['pending', 'success', 'failure']},
    verificationError: {
      bsonType: 'string',
      enum: ['', 'INVALID_DOCUMENT']
    }
  }
};

const IBAN_REGEX = /^([A-Z]{2})([0-9]{2})([A-Z0-9]{9,30})$/;
const BIC_REGEX = /^([A-Z]{4})([A-Z]{2})([A-Z0-9]{2})([A-Z0-9]{3})?$/;

const validateIbanChecksum = (iban: string): boolean => {
  const sanitizedIban = iban.replace(/[^A-Z0-9]+/gi, '').toUpperCase();
  const matches = sanitizedIban.match(/^([A-Z]{2})([0-9]{2})([A-Z0-9]{9,30})$/);
  if (!matches) {
    return false;
  }
  // Replace upper-case characters by numbers from 10 to 35
  const numberedIban = (matches[3] + matches[1] + matches[2]).replace(/[A-Z]/g, (ch) =>
    (ch.charCodeAt(0) - 55).toString()
  );
  // The resulting number would be to long for javascript to handle without loosing precision.
  // so the trick is to chop the string up in smaller parts.
  const mod97 = numberedIban.match(/\d{1,7}/g)!.reduce<number>((total, curr) => Number(total + curr) % 97, 0);
  return mod97 === 1;
};

export const bankAccountSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    holder: {bsonType: 'string', required: true},
    iban: {
      bsonType: 'string',
      pattern: IBAN_REGEX.toString().slice(1, -1),
      required: true,
      validate: [validateIbanChecksum, 'invalid iban checksum']
    },
    bic: {bsonType: 'string', pattern: BIC_REGEX.toString().slice(1, -1)}
    // country: {bsonType: 'string', minLength: 3, maxLength: 3, validate: [isISO31661Alpha3, 'invalid nationality']},
  }
};
/*
  const iban = String(input)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
    */

export const workerProviderSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    id: {bsonType: 'string'},
    isBlacklisted: {bsonType: 'bool'},
    updatedAt: {bsonType: 'date'},
    createdAt: {bsonType: 'date'}
  }
};

export const documentSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    type: {bsonType: 'string', required: true, enum: ['recommendationLetter', 'kbis', 'insuranceCertificate', 'other']},
    name: {bsonType: 'string', required: true},
    path: {bsonType: 'string', required: true}
  }
};

export const workplaceRoleSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    organization: {
      bsonType: 'objectId',
      ref: 'Organization',
      required: true
    },
    name: {bsonType: 'string', required: true}
  }
};
