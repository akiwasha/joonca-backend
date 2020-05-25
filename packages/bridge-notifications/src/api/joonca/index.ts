import assert from 'assert';
import client from './client';

const isString = (maybeString: any) => typeof maybeString === 'string';
const parseQueryParams = (queryParams: {[s: string]: any}) =>
  Object.keys(queryParams).map((key) => {
    const value = queryParams[key];
    return [key, isString(value) ? value : JSON.stringify(value)];
  });

export const getMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/missions/${sid}`, {query, json: true});
  return body;
};

export const getApplication = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/applications/${sid}`, {query, json: true});
  return body;
};

export const getUserDevices = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/users/${sid}/devices`, {query, json: true});
  return body;
};
