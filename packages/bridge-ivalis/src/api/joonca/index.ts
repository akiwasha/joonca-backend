import assert from 'assert';
import client from './client';

type MissionInput = {[s: string]: any};
type TimesheetInput = {[s: string]: any};
type WorkerInput = {[s: string]: any};
type ApplicationInput = {[s: string]: any};
type EnrollmentInput = {[s: string]: any};

// @TODO build a queryParam plugin and use client directly?

const isString = (maybeString: any) => typeof maybeString === 'string';
const parseQueryParams = (queryParams: {[s: string]: any}) =>
  Object.keys(queryParams).map(key => {
    const value = queryParams[key];
    return [key, isString(value) ? value : JSON.stringify(value)];
  });

export const createMission = async (mission: MissionInput) => {
  assert(mission);
  const {body} = await client.post('/missions', {body: mission, json: true});
  return body;
};

export const createTimesheet = async (mission: TimesheetInput) => {
  assert(mission);
  const {body} = await client.post('/timesheets', {body: mission, json: true});
  return body;
};

export const updateMission = async (sid: string, mission: MissionInput) => {
  assert(sid && mission);
  const {body} = await client.patch(`/missions/${sid}`, {body: mission, json: true});
  return body;
};

export const rescheduleMission = async (sid: string, mission: MissionInput) => {
  assert(sid);
  const {body} = await client.post(`/missions/${sid}/reschedule`, {body: mission, json: true});
  return body;
};

export const updateTimesheet = async (sid: string, timesheet: TimesheetInput) => {
  assert(sid && timesheet);
  const {body} = await client.patch(`/timesheets/${sid}`, {body: timesheet, json: true});
  return body;
};

export const updateWorker = async (sid: string, worker: WorkerInput) => {
  assert(sid && worker);
  const {body} = await client.patch(`/workers/${sid}`, {body: worker, json: true});
  return body;
};

export const updateApplication = async (sid: string, application: ApplicationInput) => {
  assert(sid && application);
  const {body} = await client.patch(`/applications/${sid}`, {body: application, json: true});
  return body;
};

export const updateEnrollment = async (sid: string, enrollment: EnrollmentInput) => {
  assert(sid && enrollment);
  const {body} = await client.patch(`/enrollments/${sid}`, {body: enrollment, json: true});
  return body;
};

export const findMission = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get('/missions', {query, json: true});
  return body;
};

export const findApplication = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get('/applications', {query, json: true});
  return body;
};

export const findEnrollment = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get('/enrollments', {query, json: true});
  return body;
};

export const findTimesheet = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get('/timesheets', {query, json: true});
  return body;
};

export const findWorker = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get('/workers', {query, json: true});
  return body;
};

export const getMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/missions/${sid}`, {query, json: true});
  return body;
};

export const getEnrollment = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/enrollments/${sid}`, {query, json: true});
  return body;
};

export const getTimesheet = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/timesheets/${sid}`, {query, json: true});
  return body;
};

export const cancelMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.post(`/missions/${sid}/cancel`, {query, json: true});
  return body;
};

export const endMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.post(`/missions/${sid}/end`, {query, json: true});
  return body;
};

export const scheduleMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.post(`/missions/${sid}/schedule`, {query, json: true});
  return body;
};

export const fetchMissionApplications = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/missions/${sid}/applications`, {query, json: true});
  return body;
};

export const fetchMissions = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/missions`, {query, json: true});
  return body;
};
