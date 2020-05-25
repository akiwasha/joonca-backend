// import assert from 'assert';
import assert from 'assert';
import client from './client';

const isString = (maybeString: any) => typeof maybeString === 'string';
const parseQueryParams = (queryParams: {[s: string]: any}) =>
  Object.keys(queryParams).map((key) => {
    const value = queryParams[key];
    return [key, isString(value) ? value : JSON.stringify(value)];
  });

export const getSirenDetails = async (siren: string, queryParams: {[s: string]: any} = {}) => {
  assert(siren);
  const searchParams = parseQueryParams(queryParams);
  const query = new URLSearchParams(searchParams);
  const {body} = await client.get(`/siren/${siren}`, {query, json: true});
  return body;
};
