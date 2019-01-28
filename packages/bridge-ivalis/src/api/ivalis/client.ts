import got from 'got';
import {USER_AGENT, IVALIS_API_ENDPOINT, IVALIS_API_KEY} from 'src/config/env';

const client = got.extend({
  baseUrl: IVALIS_API_ENDPOINT,
  // responseType: 'json',
  json: true,
  headers: {
    'X-Api-Key': IVALIS_API_KEY,
    'User-Agent': USER_AGENT
  }
});

export default client;
