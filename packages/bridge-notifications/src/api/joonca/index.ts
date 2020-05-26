import assert from 'assert';
import client from './client';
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

export const getMission = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`/missions/${sid}`, {searchParams});
  return body;
};

export const getApplication = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`/applications/${sid}`, {searchParams});
  return body;
};

export const getUserDevices = async (sid: string, queryParams: QueryParams = {}): Promise<UnknownBody> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<UnknownBody>(`/users/${sid}/devices`, {searchParams});
  return body;
};
