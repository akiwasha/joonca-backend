import fs from 'fs';
import assert from 'assert';
// import {isPlainObject} from 'lodash';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';
import client from './../client';
import createError from 'http-errors';

const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

const fixtures = {
  account: 'account.json',
  notifications: 'notifications_1.json',
  timesheet: 'timesheet_1.json',
  person: 'person_1.json',
  enrollment: 'enrollment_1.json',
  order: 'order_190117.json'
};

const overrides = {
  order: {},
  timesheet: {},
  enrollment: {},
  person: {}
};
export const __overrideNamedFixture = (payload = {}) => {
  Object.assign(fixtures, payload);
};
export const __overrideMockedOrder = (payload = {}) => {
  Object.assign(overrides.order, payload);
};

export const fetchApiAccount = async () => {
  // const {body} = await client.get('apiaccount');
  // await writeFile(`${__dirname}/out.json`, JSON.stringify({body}, null, 2));d
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/${fixtures.account}`);
  const {body} = JSON.parse(buffer.toString('utf8'));
  return body;
};

export const fetchNotifications = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/${fixtures.notifications}`);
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
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/${fixtures.order}`);
  const {body} = JSON.parse(buffer.toString('utf8'));
  return {...body.order, ...overrides.order};
};

export const getTimesheet = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/${fixtures.timesheet}`);
  const body = JSON.parse(buffer.toString('utf8'));
  if (body.error && body.error.code === 'ERR-getTimesheet-0002') {
    throw createError(404, body.error.message);
  }
  return {...body.timesheet, ...overrides.timesheet};
};

export const getPerson = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/${fixtures.person}`);
  const {body} = JSON.parse(buffer.toString('utf8'));
  // if (body.error && body.error.code === 'ERR-getTimesheet-0002') {
  //   throw createError(404, body.error.message);
  // }
  return {...body.person, ...overrides.person};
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
export const getEnrollment = async (id: string) => {
  d({fixtures});
  d({getEnrollment: `${FIXTURES_PATH}/ivalis/${fixtures.enrollment}`});
  const buffer = await readFile(`${FIXTURES_PATH}/ivalis/${fixtures.enrollment}`);
  const enrollment = JSON.parse(buffer.toString('utf8'));
  return {...enrollment, ...overrides.enrollment};
};

export const correctTimesheetById = async (id: string, timesheet: Timesheet) => {
  return {
    timesheet: {
      corrections: [
        {
          id: '0031X000005hwwtQAA'
        }
      ]
    }
  };
};

export const validateTimesheetById = async (id: string, timesheet: Timesheet) => {
  return {ok: 1};
};
