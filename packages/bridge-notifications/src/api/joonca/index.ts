import assert from 'assert';
import client from './client';

const isString = (maybeString: any) => typeof maybeString === 'string';
const parseQueryParams = (queryParams: {[s: string]: any}) =>
  Object.keys(queryParams).map(key => {
    const value = queryParams[key];
    return [key, isString(value) ? value : JSON.stringify(value)];
  });

export const getApplication = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = new URLSearchParams(searchParams);
  const {body} = await client.get(`/applications/${sid}`, {query, json: true});
  return body;
};
