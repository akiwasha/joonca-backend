import fs from 'fs';
import {promisify} from 'util';
import assert from 'assert';
import client from './client';
import {isPlainObject} from 'lodash';
import {FIXTURES_PATH, IVALIS_ACKNOWLEDGE} from 'src/config/env';

const readFile = promisify(fs.readFile);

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
  if (IVALIS_ACKNOWLEDGE) {
    const {body} = await client.post('/notification/acknowledge', {body: reqBody, json: true});
  }
  // body === 'n'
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
  const {body} = await client.post(`/order/${id}/reply`, {query, body: {order: reply}, json: true});
  // body === ''
  return {ok: 1};
};
