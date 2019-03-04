// @docs https://app.swaggerhub.com/apis/ivalisgroup/hrprovider/0.3

import fs from 'fs';
import {promisify} from 'util';
import assert from 'assert';
import client from './client';
import {isPlainObject} from 'lodash';
import {FIXTURES_PATH, IVALIS_ACKNOWLEDGE} from 'src/config/env';

const readFile = promisify(fs.readFile);

interface HTTPResponseBody {
  [s: string]: any;
}

export const fetchApiAccount = async () => {
  const {body} = await client.get('/apiaccount');
  return body;
};

export const fetchNotifications = async () => {
  const {body} = await client.get('/notification');
  // const buffer = await readFile(`${FIXTURES_PATH}/ivalis/notifications.json`);
  // const {body} = JSON.parse(buffer.toString('utf8'));
  // Checks
  assert(isPlainObject(body));
  const {list = []} = body.notifications;
  assert(Array.isArray(list));
  return list;
};

export const acknowledgeNotifications = async (list: Array<string> = []) => {
  assert(Array.isArray(list) && list.length > 0);
  const reqBody = {notifications: {list: list.map(id => ({id}))}};
  if (!IVALIS_ACKNOWLEDGE) {
    return {ok: 1};
  }
  const {body: resBody} = await client.post('/notification/acknowledge', {body: reqBody, json: true});
  // return resBody;
  return {ok: 1};
};

export const getOrder = async (id: string) => {
  const {body} = await client.get(`/order/${id}`);
  // Checks
  assert(body && body.order);
  return body.order;
};

export const replyOrder = async (id: string, answer: boolean, reply = {}) => {
  const query = new URLSearchParams([['response', answer ? 'accept' : 'reject']]);
  const {body: resBody} = await client.post(`/order/${id}/reply`, {query, body: {order: reply}, json: true});
  // return resBody;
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
  const {body: resBody} = await client.post('/person', {body: reqBody, json: true});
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
export type EnrollmentResponseBody = {
  enrollment: {
    id: string;
  };
};

export const createEnrollment = async (enrollment: EnrollmentInput) => {
  const {personId, orderId, ...otherProps} = enrollment;
  const query = new URLSearchParams([['personId', personId], ['orderId', orderId]]);
  const reqBody = {enrollment: otherProps};
  const {body: resBody} = await client.post('/enrollment', {query, body: reqBody, json: true});
  assert(resBody && resBody.enrollment && resBody.enrollment.id, 'Unexpected createEnrollment HTTPResponse body');
  return resBody as EnrollmentResponseBody;
};
