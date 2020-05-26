// @docs https://app.swaggerhub.com/apis/ivalisgroup/hrprovider/1.0

import assert from 'assert';
import client from './client';
import {isPlainObject, has} from 'lodash';
import {IS_PROD} from 'src/config/env';
import log, {chalkNumber} from 'src/utils/logger';
import {URLSearchParams} from 'url';

type UnknownObject = Record<string, unknown>;
type UnknownBody = UnknownObject;
type QueryParams = UnknownObject;
const isString = (maybeString: unknown): maybeString is string => typeof maybeString === 'string';
const parseQueryParams = (queryParams: QueryParams): URLSearchParams =>
  new URLSearchParams(
    Object.keys(queryParams).map<[string, string]>((key) => {
      const value = queryParams[key];
      return [key, isString(value) ? value : JSON.stringify(value)];
    })
  );

type SalesforceId = string;

export const fetchApiAccount = async (): Promise<UnknownBody> => {
  const {body} = await client.get<UnknownBody>('apiaccount');
  return body;
};

type IvalisNotification = {
  id: string;
  operation: string;
  object: string;
  recordId: string;
  timestamp: string;
};

type NotificationResponse = {
  notifications: {
    list: IvalisNotification | Array<IvalisNotification>;
  };
};

export const fetchNotifications = async (): Promise<NotificationResponse['notifications']['list']> => {
  const {body} = await client.get<NotificationResponse>('notification');
  // Checks
  assert(isPlainObject(body) && has(body, 'notifications'), 'Unexpected Ivalis API response format');
  let {list = []} = body.notifications;
  // Fix bad API response
  if (isPlainObject(list)) {
    list = [list as IvalisNotification];
  }
  assert(Array.isArray(list), 'Unexpected Ivalis API response format');
  return list;
};

type NotificationAcknowledgeResponse = {
  notifications: {
    list: Pick<IvalisNotification, 'id'> | Array<Pick<IvalisNotification, 'id'>>;
  };
};

export const acknowledgeNotifications = async (list: Array<string> = []): Promise<{ok: 1}> => {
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
  await client.post<NotificationAcknowledgeResponse>('notification/acknowledge', {json: reqBody});
  return {ok: 1};
};

export const getOrder = async (id: string): Promise<UnknownObject> => {
  const {body} = await client.get<{order: UnknownObject}>(`/order/${id}`);
  assert(body && body.order);
  return body.order;
};

export const getPerson = async (id: string): Promise<UnknownObject> => {
  const {body} = await client.get<{person: UnknownObject}>(`/person/${id}`);
  assert(body && body.person);
  return body.person;
};

export const replyOrder = async (id: string, answer: boolean, reply = {}): Promise<{ok: 1}> => {
  const searchParams = new URLSearchParams([['response', answer ? 'accept' : 'reject']]);
  await client.post(`/order/${id}/reply`, {searchParams, json: {order: reply}});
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

export const createPerson = async (person: PersonInput): Promise<PersonResponseBody> => {
  const reqBody = {person};
  const {body: resBody} = await client.post<PersonResponseBody>('person', {json: reqBody});
  assert(resBody && resBody.person && resBody.person.id, 'Unexpected createPerson HTTPResponse body');
  return resBody;
};

// Enrollments
//

export type EnrollmentInput = {
  personId: string;
  orderId: string;
  idExternal: string;
  additionalPerson: boolean;
  hourlyRate: number;
  comment: string;
};
export type Enrollment = {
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
export type EnrollmentOutput = Pick<Enrollment, 'id'>;

export const createEnrollment = async (enrollment: EnrollmentInput): Promise<EnrollmentOutput> => {
  const {personId, orderId, ...otherProps} = enrollment;
  const searchParams = new URLSearchParams([
    ['personId', personId],
    ['orderId', orderId]
  ]);
  const reqBody = {enrollment: otherProps};
  const {body: resBody} = await client.post<{enrollment: EnrollmentOutput}>('enrollment', {
    searchParams,
    json: reqBody
  });
  assert(resBody && resBody.enrollment && resBody.enrollment.id, `Unexpected createEnrollment HTTPResponse body`);
  return resBody.enrollment;
};

export const deleteEnrollment = async (enrollmentId: string): Promise<{ok: 1}> => {
  assert(enrollmentId, 'Missing enrollmentId');
  await client.delete<null>(`/enrollment/${enrollmentId}`, {});
  return {ok: 1};
};

export const getEnrollment = async (id: string): Promise<Enrollment> => {
  const {body: resBody} = await client.get<{enrollment: Enrollment}>(`/enrollment/${id}`);
  assert(
    resBody && resBody.enrollment && resBody.enrollment.id,
    `Unexpected getEnrollment HTTPResponse body for id="${id}"`
  );
  return resBody.enrollment;
};

// Timesheets
//

export type TimesheetWorkHours = {
  total: number;
  day: number;
  night: number;
};

export type TimesheetCorrection = {
  id: SalesforceId;
  idExternal: string;
  pending: boolean;
  hrProviderComment: string;
  ivalisComment: string;
  initiatedByIvalis: boolean;
  timestamp: string;
};

export type TimesheetWorkPeriod = {
  start: string;
  end: string;
};

export type Timesheet = {
  id: SalesforceId;
  idExternal: string;
  subsidiary: string;
  personId: SalesforceId;
  orderId: SalesforceId;
  enrollmentId: SalesforceId;
  acronym: string;
  role: string;
  level: string;
  workHours: TimesheetWorkHours;
  workPeriods: TimesheetWorkPeriod[];
  corrections: TimesheetCorrection[];
  earlyDeparture: boolean;
  blacklisted: boolean;
  validated: boolean;
  validationComment: string;
  timestamp: string;
};

export const getTimesheet = async (id: string): Promise<Timesheet> => {
  const {body} = await client.get<{timesheet: Timesheet}>(`/timesheet/${id}`);
  assert(body && body.timesheet);
  return body.timesheet;
};

type CorrectTimesheetResponse = {
  timesheet: {
    corrections: Pick<TimesheetCorrection, 'id'>[];
  };
};

type JooncaTimesheet = UnknownObject;

export const correctTimesheetById = async (id: string, timesheet: JooncaTimesheet) => {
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
  const {body: resBody} = await client.post<CorrectTimesheetResponse>(`/timesheet/${id}/correct`, {json: reqBody});
  assert(resBody && resBody.timesheet, 'Unexpected correctTimesheetById HTTPResponse body');
  return resBody;
};

export const validateTimesheetById = async (id: string, timesheet: JooncaTimesheet): Promise<{ok: 1}> => {
  const reqBody = {timesheet: {idExternal: timesheet._sid, validationComment: ''}};
  await client.post<null>(`/timesheet/${id}/validate`, {json: reqBody});
  return {ok: 1};
};
