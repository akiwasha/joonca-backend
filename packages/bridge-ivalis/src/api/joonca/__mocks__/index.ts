// @see https://jestjs.io/docs/en/tutorial-async
// @ts-nocheck

import fs from 'fs';
import nock from 'nock';
import sinon from 'sinon';
import assert from 'assert';
import {promisify} from 'util';
import {FIXTURES_PATH, JOONCA_API_ENDPOINT} from 'src/config/env';
import {ObjectId} from 'mongodb';

// @TODO
// import {resolve, basename} from 'path';
// const allMethods = jest.requireActual(resolve(`${__dirname}/../${basename(__filename)}`));

// const SID_REGEX = /^[a-z0-9\-\_]{7,14}$/i;

// nock(JOONCA_API_ENDPOINT)
//   .get('/workers')
//   .query(true)
//   .reply(
//     200,
//     (uri, requestBody) => {
//       const buffer = fs.readFileSync(`${FIXTURES_PATH}/joonca/${fixtures.worker}`);
//       const payload = JSON.parse(buffer.toString('utf8'));
//       return [{...payload, ...overrides.worker}];
//     },
//     {'Content-Type': 'application/json'}
//   );

// sinon
//   .createFakeServer()
//   .respondWith('GET', `${JOONCA_API_ENDPOINT}/workers`, [
//     200,
//     {'Content-Type': 'application/json'},
//     '[{ "id": 12, "comment": "Hey there" }]'
//   ]);

// export {findWorker};

// Fixtures
const fixtures = {
  applications: 'application.json',
  timesheet: 'timesheet_1.json',
  worker: 'worker_1.json',
  enrollment: 'enrollment_1.json'
};
// Overrides
const overrides = {
  application: {},
  timesheet: {},
  mission: {},
  worker: {},
  enrollment: {}
};
export const __overrideNamedFixture = (payload = {}) => {
  Object.assign(fixtures, payload);
};
export const __overrideMockedMission = (payload: {[s: string]: any}) => {
  Object.assign(overrides.mission, payload);
};
export const __overrideMockedApplicaiton = (payload: {[s: string]: any}) => {
  Object.assign(overrides.application, payload);
};

const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

export const getMission = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/mission.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, ...overrides.mission};
};
export const getTimesheet = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/${fixtures.timesheet}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, ...overrides.timesheet};
};
export const getEnrollment = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/${fixtures.enrollment}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, ...overrides.enrollment};
};
export const findEnrollment = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/${fixtures.enrollment}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return [{...payload, ...overrides.enrollment}];
};

export const findMission = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/mission.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return [{...payload, ...overrides.mission}];
};
export const findApplication = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/${fixtures.applications}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return [{...payload, ...overrides.mission}];
};
export const findTimesheet = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/${fixtures.timesheet}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return [{...payload, ...overrides.mission}];
};
export const findWorker = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/${fixtures.worker}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return [{...payload, ...overrides.worker}];
};

export const createMission = async (mission) => {
  return {...mission, _id: '5c4b0a45c6f65037743f94f9', _sid: '5gl0ZzoFf'};
};
export const createTimesheet = async (timesheet) => {
  return {...timesheet, _id: '5c4b0a45c6f65037743f94f9', _sid: '5gl0ZzoFf'};
};
export const updateMission = async (sid, mission) => {
  return {ok: 1, n: 1};
};
export const updateWorker = async (sid, worker) => {
  return {ok: 1, n: 1};
};
export const updateApplication = async (sid, worker) => {
  return {ok: 1, n: 1};
};
export const updateTimesheet = async (sid, worker) => {
  return {ok: 1, n: 1};
};
export const updateEnrollment = async (sid, worker) => {
  return {ok: 1, n: 1};
};
export const cancelMission = async () => {
  return {ok: 1, n: 1};
};
export const closeMission = async () => {
  return {ok: 1, n: 1};
};
export const rescheduleMission = async () => {
  return {ok: 1, n: 1};
};
export const scheduleMission = async () => {
  return {ok: 1, n: 1};
};

export const fetchMissionApplications = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/missionApplications.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
  // return {...payload, ...overrides.mission};
};
