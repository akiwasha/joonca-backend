import {googleCombinedSearch, googleForwardGeocodePlace} from '@joonca/utils-maps';
import assert from 'assert';
import dayjs from 'dayjs';
import createError from 'http-errors';
import {get, isDate} from 'lodash';
import {PersonInput} from 'src/api/ivalis';
import {
  IS_PROD,
  IVALIS_CONTACT_EMAIL,
  IVALIS_CONTACT_NUMBER,
  IVALIS_ORGANIZATION_ID,
  IVALIS_POSITION_ID
} from 'src/config/env';
import log from 'src/utils/logger';
import * as Sentry from '@sentry/node';
import type {IvalisTimesheet, TimesheetWorkPeriod, Timesheet, ISODate} from '@joonca/typings';
import {IvalisOrder} from 'src/api/ivalis/typings';

const LOCAL_DATE_REGEX = new RegExp(
  '^((?:2|1)\\d{3}(?:-|\\/)(?:(?:0[1-9])|(?:1[0-2]))(?:-|\\/)(?:(?:0[1-9])|(?:[1-2][0-9])|(?:3[0-1]))(?:T|\\s)(?:(?:[0-1][0-9])|(?:2[0-3])):(?:[0-5][0-9]):(?:[0-5][0-9]))\\.(?:[0-9]{3})$',
  'i'
);
const parseLocalDate = (date: string) => {
  assert(LOCAL_DATE_REGEX.test(date), `Invalid local date="${date}"`);
  return new Date(`${date}Z`);
};
const asUTCDate = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const asUTCTime = (date: Date) =>
  new Date(Date.UTC(1970, 0, 1, date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()));
const asDate = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const asTime = (date: Date) => new Date(1970, 0, 1, date.getHours(), date.getMinutes(), 0);

const castScheduleAsProps = (schedule): Partial<MissionSchema> => {
  // d({schedule});
  const weekDays = [0, 1, 2, 3, 4, 5, 6];
  // { before: { estimatedDuration: 10, meetingTime: '2019-02-18T08:00:00.000', startTime: '2019-02-18T08:15:00.000' } }
  const {
    startTime: scheduleStartTime,
    meetingTime,
    endTime: scheduleEndTime,
    estimatedDuration,
    enrollmentDeadline
  } = schedule;
  assert((scheduleStartTime && scheduleEndTime) || (scheduleStartTime && estimatedDuration), 'Invalid Ivalis schedule');

  const scheduleStartDate = parseLocalDate(scheduleStartTime);
  const scheduleEndDate = scheduleEndTime
    ? parseLocalDate(scheduleEndTime)
    : new Date(scheduleStartDate.getTime() + estimatedDuration * 36e5);
  const scheduleMeetingDate = parseLocalDate(meetingTime);
  const enrollmentDeadlineDate = parseLocalDate(enrollmentDeadline);

  const startDate = asUTCDate(scheduleStartDate);
  const startTime = asUTCTime(scheduleStartDate);
  // d({scheduleStartTime, scheduleStartDate, startDate, startTime});

  const endDate = asUTCDate(scheduleEndDate);
  const endTime = asUTCTime(scheduleEndDate);
  // d({scheduleEndTime, scheduleEndDate, endDate, endTime});

  const elapsedDays = (endDate.getTime() - startDate.getTime()) / 864e5;
  assert(elapsedDays <= 1, 'Ivalis missions are expected to be single day');

  const dateSlot = {
    startDate,
    endDate: startDate,
    startTime,
    endTime
  };

  const meetingTimeMinutes = (scheduleStartDate.getTime() - scheduleMeetingDate.getTime()) / 60e3;
  assert(meetingTimeMinutes >= 0, `Invalid meetingTimeMinutes=${meetingTimeMinutes}`);
  const enrollmentDeadlineHours = (scheduleStartDate.getTime() - enrollmentDeadlineDate.getTime()) / 36e5;
  assert(enrollmentDeadlineHours > 0, `Invalid enrollmentDeadlineHours=${enrollmentDeadlineHours}`);
  return {
    dateSlots: [dateSlot],
    ofVariableDuration: true,
    estimatedDriftHours: 1,
    enrollmentDeadlineHours,
    meetingTimeMinutes
  };
};

const ORDER_DEFAULTS = {
  scheduleDetails: "Merci de vous présenter 15 minutes avant l'heure de début de la mission.",
  positionDetails:
    'Le travail d’inventoriste est principalement constitué du comptage des fournitures, objets ou autres marchandises des établissements de vente. Une bonne attitude dans la relation avec le client est attendue.',
  publicDetails: "Une tenue correcte et adaptée est exigée pendant toute la durée de l'inventaire.",
  privateDetails: ''
};

export const castIvalisOrderAsMission = async (order: IvalisOrder) => {
  const {id, mission, request} = order;
  const {location, description = {}, schedule = {}} = mission;
  const {numberPersons, maxHourlyRate, enrollmentDeadline, comment} = request;
  const {
    longDescription,
    privateDetails = ORDER_DEFAULTS.privateDetails,
    publicDetails = ORDER_DEFAULTS.publicDetails,
    shortDescription
  } = description;

  let status = 'scheduled'; // Default to status scheduled

  // projet/population
  const storeBrand = `${get(order, 'mission.subProject.project.store.brand', '?')}`;
  const storeName = `${get(order, 'mission.subProject.project.store.name', '')}`;

  const internalReference = `id${get(order, 'mission.subProject.project.idValis', '?')}/${get(order, 'idValis', '?')}`;
  const internalTitle = `${storeBrand || ''}${storeName ? ` - ${storeName}` : ''}`;
  const internalDetails = `${comment || ''}`;

  // Place
  const {comment: placeDetails = ''} = location;
  const {street, postalCode, city, country} = location.address;
  const placeQuery = `${storeBrand} ${storeName}, ${street}, ${postalCode} ${city}, ${country}`;
  log.info(`About to geocode placeName="${placeQuery}"`);
  let place = null;
  try {
    place = await googleCombinedSearch(placeQuery);
  } catch (err) {
    log.warn(`Encountered an error when forwardGeocodePlace for placeQuery="${placeQuery}"\n${err}`);
  }
  if (!place) {
    log.warn(`Failed initial forwardGeocodePlace for placeQuery="${placeQuery}"`);
    if (IS_PROD) {
      Sentry.captureException(createError(400, `Failed forwardGeocodePlace for placeQuery="${placeQuery}"`));
    }
    status = 'draft'; // revert to draft status
    place = {
      // id: '',
      address: '75000 Paris',
      // streetNumber: '167',
      // route: 'Boulevard Victor Hugo',
      postalCode: '75000',
      locality: 'Paris',
      country: 'France',
      location: {
        type: 'Point',
        coordinates: [0, 0]
      },
      provider: 'none',
      query: placeQuery
      // name: 'E.Leclerc CLICHY'
    };
  }

  const jooncaMission = {
    // Position
    headCount: numberPersons * 1,
    position: IVALIS_POSITION_ID, // "role": "Le rôle"
    positionDetails: longDescription || shortDescription || ORDER_DEFAULTS.positionDetails,
    // - experience
    experienceLevel: 'A1', // "level": "Le niveau",
    educationLevel: 'L4', // "profile": "Le profile",
    languageLevels: {fr: 'C1'},
    // - salary
    salary: 14,
    // salary: maxHourlyRate ? maxHourlyRate * 1 : MINIMUM_SALARY,
    salaryType: 'hourly',

    // Dates
    ...castScheduleAsProps({...schedule, enrollmentDeadline}),
    scheduleDetails: ORDER_DEFAULTS.scheduleDetails,

    // Places
    place: {...place, query: placeQuery},
    placeDetails,
    placePrivacy: 'private',

    // Infos
    organization: IVALIS_ORGANIZATION_ID,
    internalTitle,
    internalReference,
    internalDetails,
    privateDetails,
    publicDetails,
    // Contact
    supportEmail: IVALIS_CONTACT_EMAIL,
    supportPhoneNumber: IVALIS_CONTACT_NUMBER,

    // Status
    status,
    // positionDetails,
    provider: 'ivalis',
    providerId: `${id}`
  };
  return jooncaMission;
};

type WorkerDocument = {[s: string]: any};

export const castWorkerAsIvalisPerson: (worker: WorkerDocument) => PersonInput = (worker) => {
  const {_sid: workerSid, birthDate, user, homePlace} = worker;
  const {firstName, lastName, phoneNumber, email} = user;
  const shortBirthdate = dayjs(birthDate).format('YYYY-MM-DD');

  const {streetNumber, route, locality, country, postalCode} = homePlace;
  const address = {
    street: `${streetNumber} ${route}`,
    postalCode,
    city: locality,
    // state: '',
    country
  };

  const person: PersonInput = {
    idExternal: workerSid,
    firstName,
    lastName,
    birthdate: shortBirthdate,
    phone: phoneNumber,
    email,
    address
    // "nationalPersonId": "string",
    // "nationalRegistryId": "string",
    // "bic": "string",
    // "iban": "string"
  };
  return person;
};

export const castIvalisTimesheet = (
  ivalisTimesheet: IvalisTimesheet,
  otherProps: Partial<Timesheet> = {}
): Timesheet => {
  const {
    id: providerId,
    validated: isValidated,
    blacklisted: isBlacklisted,
    earlyDeparture: wasEarlyDeparture,
    // workHours,
    workPeriods: ivalisWorkPeriods = []
  } = ivalisTimesheet;

  const ivalisWorkPeriodsAsArray = Array.isArray(ivalisWorkPeriods) ? ivalisWorkPeriods : [ivalisWorkPeriods];

  // Cast as a local UTC date
  const workPeriods = ivalisWorkPeriodsAsArray.map(({start, end}) => ({
    startDate: new Date(`${start}Z`),
    endDate: new Date(`${end}Z`)
  }));

  const blames: Timesheet['blames'] = wasEarlyDeparture ? ['wasEarlyDeparture'] : [];

  const timesheet: Timesheet = {
    ...otherProps,

    isValidated,
    validatedAt: isValidated ? new Date() : undefined,
    wasFullfilled: true,

    // workHours,
    workPeriods,
    blames: blames,
    wasBlacklisted: isBlacklisted,

    // Source
    provider: 'ivalis',
    providerId
  };
  // d({ivalisTimesheet, timesheet});
  return timesheet;
};

export const stringifyWorkPeriods = (workPeriods: TimesheetWorkPeriod<Date>): TimesheetWorkPeriod<ISODate> =>
  workPeriods.map(({startDate, endDate}) => ({
    startDate: isDate(startDate) ? startDate.toISOString() : startDate,
    endDate: isDate(endDate) ? endDate.toISOString() : endDate
  }));
