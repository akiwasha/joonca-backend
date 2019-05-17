// import assert from 'assert';
import assert from 'assert';
import client from './client';

const isString = (maybeString: any) => typeof maybeString === 'string';
const parseQueryParams = (queryParams: {[s: string]: any}) =>
  Object.keys(queryParams).map(key => {
    const value = queryParams[key];
    return [key, isString(value) ? value : JSON.stringify(value)];
  });

export const fetchMissions = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = new URLSearchParams(searchParams);
  const {body} = await client.get('/missions', {query, json: true});
  return body;
};

export const fetchPastMissions = async (queryParams: {[s: string]: any} = {}) => {
  const currentDate = new Date().toISOString();
  // {status: {$in: ['published', ]}}
  return await fetchMissions({
    ...queryParams,
    filter: {status: {$in: ['published']}, startsAt: {$lt: currentDate}}
    // population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });
};

export const terminateMission = async (sid: string) => {
  assert(sid);
  const {body} = await client.post(`/missions/${sid}/terminate`, {body: {}, json: true});
  return body;
};
