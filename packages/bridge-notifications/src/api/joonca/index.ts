import assert from 'assert';
import client from './client';

export const getApplication = async (sid: string, query = {}) => {
  assert(sid);
  const {body} = await client.get(`/applications/${sid}`, {query, json: true});
  d({body});
  return body;
};
