import assert from 'assert';
import client from './client';

type MissionInput = {[s: string]: any};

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

export const updateMission = async (sid: string, mission: MissionInput) => {
  assert(sid && mission);
  const {body} = await client.patch(`/missions/${sid}`, {body: mission, json: true});
  return body;
};

export const findMission = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get('/missions', {query, json: true});
  return body;
};

export const getMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/missions/${sid}`, {query, json: true});
  return body;
};

export const cancelMission = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.post(`/missions/${sid}/cancel`, {query, json: true});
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
