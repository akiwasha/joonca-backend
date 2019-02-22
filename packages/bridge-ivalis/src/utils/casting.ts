import assert from 'assert';
import {forwardGeocodePlace} from '@joonca/utils-maps';
import {IVALIS_ORGANIZATION_ID, IVALIS_POSITION_ID, IVALIS_CONTACT_NUMBER} from 'src/config/env';

const MINIMUM_SALARY = 10.03;

const asUTCDate = (date: Date) => new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
const asUTCTime = (date: Date) => new Date(Date.UTC(1970, 0, 1, date.getHours(), date.getMinutes(), 0));

const castSchedule = schedule => {
  // d({schedule});
  const weekDays = [0, 1, 2, 3, 4, 5, 6];
  // { before: { estimatedDuration: 10, meetingTime: '2019-02-18T08:00:00.000', startTime: '2019-02-18T08:15:00.000' } }
  const {startTime: scheduleStartTime, meetingTime, endTime: scheduleEndTime, estimatedDuration} = schedule;
  assert((scheduleStartTime && scheduleEndTime) || (scheduleStartTime && estimatedDuration), 'Invalid Ivalis schedule');
  const safeScheduleEndTime =
    scheduleEndTime || new Date(+new Date(scheduleStartTime) + estimatedDuration * 36e5).toISOString();
  const scheduleStartDate = new Date(scheduleStartTime);
  const scheduleEndDate = new Date(safeScheduleEndTime);
  const scheduleMeetingDate = new Date(meetingTime);
  const startDate = asUTCDate(scheduleStartDate);
  const startTime = asUTCTime(scheduleStartDate);
  // const endDate = asUTCDate(scheduleEndDate);
  const endDate = startDate; // Single days @WARN J+1 handling
  const endTime = asUTCTime(scheduleEndDate);
  const meetingDeltaTime = new Date(scheduleStartDate.getTime() - scheduleMeetingDate.getTime());
  const dateSlot = {startDate, endDate, startTime, endTime, weekDays, meetingDeltaTime};
  if (estimatedDuration > 0) {
    dateSlot.expectedDuration = new Date(estimatedDuration * 36e5);
  }
  return [dateSlot];
};

export const castOrderAsMission = async order => {
  const {id, idValis, mission, request} = order;
  const {location = {}, description = {}, schedule = {}} = mission;
  const {numberPersons, maxHourlyRate, enrollmentDeadline, comment} = request;
  const {longDescription, privateDetails, publicDetails, shortDescription} = description;
  const {street, postalCode, city, country} = location.address;
  const place = await forwardGeocodePlace(`${street}, ${postalCode} ${city}, ${country}`);
  return {
    // Position
    headCount: numberPersons * 1,
    position: IVALIS_POSITION_ID, // "role": "Le rôle"
    positionDetails: longDescription || shortDescription,
    // - experience
    experienceLevel: 'A1', // "level": "Le niveau",
    educationLevel: 'L6', // "profile": "Le profile",
    languageLevels: {fr: 'A1'},
    // - salary
    salary: maxHourlyRate ? maxHourlyRate * 1 : MINIMUM_SALARY,
    salaryType: 'hourly',

    // Dates
    dateSlots: castSchedule(schedule),
    scheduleDetails: '',
    enrollmentDeadline: new Date(enrollmentDeadline),

    // Places
    place: {...place, name: street},
    placeDetails: location.comment,
    placePrivacy: 'private',

    // Infos
    organization: IVALIS_ORGANIZATION_ID,
    internalReference: `${idValis}`,
    privateDetails,
    publicDetails,
    contactNumber: IVALIS_CONTACT_NUMBER,

    // Status
    status: 'published',
    isDraft: false,
    isClosed: false,

    // positionDetails,
    provider: 'ivalis',
    providerId: `${id}`
  };
};
