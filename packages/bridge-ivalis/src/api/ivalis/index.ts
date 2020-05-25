// @docs https://app.swaggerhub.com/apis/ivalisgroup/hrprovider/0.3

import assert from 'assert';
import client from './client';
import {isPlainObject} from 'lodash';
import {IS_PROD} from 'src/config/env';
import log, {chalkNumber} from 'src/utils/logger';

export const fetchApiAccount = async () => {
  const {body} = await client.get('apiaccount');
  return body;
};

export const fetchNotifications = async () => {
  const {body} = await client.get('notification');
  // Checks
  assert(isPlainObject(body) && body.hasOwnProperty('notifications'), 'Unexpected Ivalis API response format');
  let {list = []} = body.notifications;
  // Fix bad API response
  if (isPlainObject(list)) {
    list = [list];
  }
  assert(Array.isArray(list), 'Unexpected Ivalis API response format');
  return list;
};

export const acknowledgeNotifications = async (list: Array<string> = []) => {
  assert(Array.isArray(list), 'Invalid notificationIdList');
  // Manual retry jobs could have no notifications to acknowledge
  if (list.length === 0) {
    log.debug('No notification ids to acknowledge.');
    return {ok: 1};
  }
  // Never acknowledge notifications when not in production
  if (!IS_PROD) {
    return {ok: 1};
  }
  log.debug(`About to acknowledge${chalkNumber(list.length)} notifications`);
  const reqBody = {notifications: {list: list.map((id) => ({id}))}};
  const {body: resBody} = await client.post('notification/acknowledge', {body: reqBody, json: true});
  // return resBody;
  return {ok: 1};
};

export const getOrder = async (id: string) => {
  const {body} = await client.get(`/order/${id}`);
  // Checks
  assert(body && body.order);
  return body.order;
};

export const getTimesheet = async (id: string) => {
  const {body} = await client.get(`/timesheet/${id}`);
  // Checks
  assert(body && body.timesheet);
  return body.timesheet;
};

export const getPerson = async (id: string) => {
  const {body} = await client.get(`/person/${id}`);
  // Checks
  assert(body && body.person);
  return body.person;
};

export const replyOrder = async (id: string, answer: boolean, reply = {}) => {
  const query = new URLSearchParams([['response', answer ? 'accept' : 'reject']]);
  const {body: resBody} = await client.post(`/order/${id}/reply`, {query, body: {order: reply}, json: true});
  // Never reply to orders when not in production
  if (!IS_PROD) {
    return {ok: 1};
  }
  return {ok: 1};
};

export type PersonInput = {
  idExternal: string;
  firstName?: string;
  lastName: string;
  birthdate?: string;
  phone?: string;
  email?: string;
  address?: {
    street: string;
    postalCode: string;
    city: string;
    state?: string;
    country: string;
  };
  nationalPersonId?: string;
  nationalRegistryId?: string;
  bic?: string;
  iban?: string;
};
export type PersonResponseBody = {
  person: {
    id: string;
  };
};

export const createPerson = async (person: PersonInput) => {
  const reqBody = {person};
  const {body: resBody} = await client.post('person', {body: reqBody, json: true});
  assert(resBody && resBody.person && resBody.person.id, 'Unexpected createPerson HTTPResponse body');
  return resBody as PersonResponseBody;
};

export type EnrollmentInput = {
  personId: string;
  orderId: string;
  idExternal: string;
  additionalPerson: boolean;
  hourlyRate: number;
  comment: string;
};
export type EnrollmentCreateResponseBody = {
  enrollment: {
    id: string;
  };
};
export type EnrollmentGetResponseBody = {
  enrollment: {
    acronym: string;
    additionalPerson: boolean;
    comment: string;
    hourlyRate: number;
    hourlyRateCurrency: 'EUR';
    id: string;
    idExternal: string;
    level: number;
    orderId: string;
    personId: string;
    role: 'CT';
    status: string;
    subsidiary: string;
    timestamp: string;
  };
};

export const createEnrollment = async (enrollment: EnrollmentInput) => {
  const {personId, orderId, ...otherProps} = enrollment;
  const query = new URLSearchParams([
    ['personId', personId],
    ['orderId', orderId]
  ]);
  const reqBody = {enrollment: otherProps};
  const {body: resBody} = await client.post('enrollment', {query, body: reqBody, json: true});
  assert(resBody && resBody.enrollment && resBody.enrollment.id, `Unexpected createEnrollment HTTPResponse body`);
  return resBody.enrollment as EnrollmentGetResponseBody['enrollment'];
};

export const deleteEnrollment = async (enrollmentId: string) => {
  assert(enrollmentId, 'Missing enrollmentId');
  const {body: resBody} = await client.delete(`/enrollment/${enrollmentId}`, {json: true});
  d({resBody});
  return resBody;
};

export const getEnrollment = async (id: string) => {
  const {body: resBody} = await client.get(`/enrollment/${id}`);
  // Checks
  assert(
    resBody && resBody.enrollment && resBody.enrollment.id,
    `Unexpected getEnrollment HTTPResponse body for id="${id}"`
  );
  return resBody.enrollment as EnrollmentGetResponseBody['enrollment'];
};

export const correctTimesheetById = async (id: string, timesheet: Timesheet) => {
  const {_sid: timesheetSid} = timesheet;
  const {workPeriods, comment} = timesheet.correction;
  const corrections = [
    {
      idExternal: timesheetSid,
      hrProviderComment: comment || ''
    }
  ];
  // Drop "Z" UTC suffic from db
  const ivalisWorkPeriods = workPeriods.map(({startDate, endDate}) => ({
    start: startDate.slice(0, -1),
    end: endDate.slice(0, -1)
  }));
  const reqBody = {timesheet: {workPeriods: ivalisWorkPeriods, corrections}};
  const {body: resBody} = await client.post(`/timesheet/${id}/correct`, {body: reqBody, json: true});
  assert(resBody && resBody.timesheet && resBody.timesheet.id, 'Unexpected correctTimesheetById HTTPResponse body');
  return resBody;
};

export const validateTimesheetById = async (id: string, timesheet: Timesheet) => {
  const reqBody = {timesheet: {idExternal: timesheet._sid, validationComment: ''}};
  const {body: resBody} = await client.post(`/timesheet/${id}/validate`, {body: reqBody, json: true});
  // d({resBody}); // === ''
  // assert(resBody && resBody.timesheet && resBody.timesheet.id, 'Unexpected validateTimesheetById HTTPResponse body');
  return {ok: 1};
};
