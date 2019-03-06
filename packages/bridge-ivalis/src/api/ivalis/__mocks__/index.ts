import fs from 'fs';
import assert from 'assert';
// import {isPlainObject} from 'lodash';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';
import client from './../client';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
// got.get(url, [options])

const overrides = {
  order: {}
};

export const fetchApiAccount = async () => {
  const {body} = await client.get('/apiaccount');
  // await writeFile(`${__dirname}/out.json`, JSON.stringify({body}, null, 2));
  return body;
};

export const fetchNotifications = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/notifications.json`);
  const {body} = JSON.parse(buffer.toString('utf8'));
  // Checks
  assert(body && body.notifications && body.notifications.list);
  const {list} = body.notifications;
  assert(Array.isArray(list));
  return list;
};

export const acknowledgeNotifications = async (list = []) => {
  assert(Array.isArray(list) && list.length > 0);
  return {ok: 1};
};

export const getOrder = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/order.json`);
  const {body} = JSON.parse(buffer.toString('utf8'));
  return {...body.order, ...overrides.order};
};

export const __overrideMockedOrder = (payload = {}) => {
  Object.assign(overrides.order, payload);
};

export const replyOrder = async (id: string, answer: boolean, reply = {}) => {
  // assert(isPlainObject(reply));
  return '';
};

export const createPerson = async () => {
  return {
    person: {
      id: '0031X000005hwwtQAA'
    }
  };
};
export const createEnrollment = async () => {
  return {enrollment: {id: 'a0R1X0000005ymAUAQ'}};
};
