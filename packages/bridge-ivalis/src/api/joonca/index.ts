import assert from 'assert';
import client from './client';
import {URLSearchParams} from 'url';
import {Invoice, Mission, Populated} from '@joonca/typings';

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

type MissionInput = UnknownObject;
type TimesheetInput = UnknownObject;
type WorkerInput = UnknownObject;
type ApplicationInput = UnknownObject;
type EnrollmentInput = UnknownObject;

export const rescheduleMission = async (sid: string, mission: MissionInput): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.post<UnknownBody>(`missions/${sid}/reschedule`, {json: mission});
  return body;
};

export const createMission = async (mission: MissionInput): Promise<UnknownBody> => {
  assert(mission);
  const {body} = await client.post<UnknownBody>('missions', {json: mission});
  return body;
};

export const createTimesheet = async (mission: TimesheetInput): Promise<UnknownBody> => {
  assert(mission);
  const {body} = await client.post<UnknownBody>('timesheets', {json: mission});
  return body;
};

export const updateMission = async (sid: string, mission: MissionInput): Promise<UnknownBody> => {
  assert(sid && mission);
  const {body} = await client.patch<UnknownBody>(`missions/${sid}`, {json: mission});
  return body;
};

export const updateTimesheet = async (sid: string, timesheet: TimesheetInput): Promise<UnknownBody> => {
  assert(sid && timesheet);
  const {body} = await client.patch<UnknownBody>(`timesheets/${sid}`, {json: timesheet});
  return body;
};

export const updateWorker = async (sid: string, worker: WorkerInput): Promise<UnknownBody> => {
  assert(sid && worker);
  const {body} = await client.patch<UnknownBody>(`workers/${sid}`, {json: worker});
  return body;
};

export const updateApplication = async (sid: string, application: ApplicationInput): Promise<UnknownBody> => {
  assert(sid && application);
  const {body} = await client.patch<UnknownBody>(`applications/${sid}`, {json: application});
  return body;
};

export const updateEnrollment = async (sid: string, enrollment: EnrollmentInput): Promise<UnknownBody> => {
  assert(sid && enrollment);
  const {body} = await client.patch<UnknownBody>(`enrollments/${sid}`, {json: enrollment});
  return body;
};

export const findMission = async (queryParams: QueryParams = {}): Promise<Mission[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Mission[]>('missions', {searchParams});
  return body;
};

export const findApplication = async (queryParams: QueryParams = {}): Promise<UnknownBody> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>('applications', {searchParams});
  return body;
};

export const findEnrollment = async (queryParams: QueryParams = {}): Promise<UnknownBody> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>('enrollments', {searchParams});
  return body;
};

export const findTimesheet = async (queryParams: QueryParams = {}): Promise<UnknownBody> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>('timesheets', {searchParams});
  return body;
};

export const findWorker = async (queryParams: QueryParams = {}): Promise<UnknownBody> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>('workers', {searchParams});
  return body;
};

export const getMission = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`missions/${sid}`, {searchParams});
  return body;
};

export const getEnrollment = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`enrollments/${sid}`, {searchParams});
  return body;
};

export const getTimesheet = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`timesheets/${sid}`, {searchParams});
  return body;
};

export const cancelMission = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.post<UnknownBody>(`missions/${sid}/cancel`, {searchParams});
  return body;
};

export const endMission = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.post<UnknownBody>(`missions/${sid}/end`, {searchParams});
  return body;
};

export const scheduleMission = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.post<UnknownBody>(`missions/${sid}/schedule`, {searchParams});
  return body;
};

export const fetchMissionApplications = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`missions/${sid}/applications`, {searchParams});
  return body;
};

export const fetchMissions = async (queryParams: QueryParams = {}): Promise<UnknownBody> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`missions`, {searchParams});
  return body;
};

export const getInvoice = async (sid: string, queryParams: QueryParams = {}): Promise<Populated<Invoice>> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Invoice>>(`invoices/${sid}`, {searchParams});
  return body;
};

export const fetchInvoices = async (queryParams: QueryParams = {}): Promise<Populated<Invoice>[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Invoice>[]>('invoices', {searchParams});
  return body;
};
