import assert from 'assert';
import client from './client';
import {URLSearchParams} from 'url';
import type {User, Mission, Application, Device, Timesheet, Enrollment, Organization, Client} from '@joonca/typings';

type UnknownObject = Record<string, unknown>;
type QueryParams = UnknownObject;
const isString = (maybeString: unknown): maybeString is string => typeof maybeString === 'string';
const parseQueryParams = (queryParams: QueryParams): URLSearchParams =>
  new URLSearchParams(
    Object.keys(queryParams).map<[string, string]>((key) => {
      const value = queryParams[key];
      return [key, isString(value) ? value : JSON.stringify(value)];
    })
  );

export const getUser = async (sid: string, queryParams: QueryParams = {}): Promise<User> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<User>(`users/${sid}`, {searchParams});
  return body;
};

export const getMission = async (sid: string, queryParams: QueryParams = {}): Promise<Mission> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Mission>(`missions/${sid}`, {searchParams});
  return body;
};

export const getApplication = async (sid: string, queryParams: QueryParams = {}): Promise<Application> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Application>(`applications/${sid}`, {searchParams});
  return body;
};

export const getEnrollment = async (sid: string, queryParams: QueryParams = {}): Promise<Enrollment> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Enrollment>(`enrollments/${sid}`, {searchParams});
  return body;
};

export const getTimesheet = async (sid: string, queryParams: QueryParams = {}): Promise<Timesheet> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Timesheet>(`timesheets/${sid}`, {searchParams});
  return body;
};

export const getUserDevices = async (sid: string, queryParams: QueryParams = {}): Promise<Device[]> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Device[]>(`users/${sid}/devices`, {searchParams});
  return body;
};

export const getOrganization = async (sid: string, queryParams: QueryParams = {}): Promise<Organization> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Organization>(`organizations/${sid}`, {searchParams});
  return body;
};

export const getClient = async (sid: string, queryParams: QueryParams = {}): Promise<Client> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Client>(`clients/${sid}`, {searchParams});
  return body;
};
