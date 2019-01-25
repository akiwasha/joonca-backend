import assert from 'assert';
import client from './client';

export const createMission = async mission => {
  assert(mission);
  const {body} = await client.post('/missions', {body: mission, json: true});
  return body;
};
