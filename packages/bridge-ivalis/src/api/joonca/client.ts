import got from 'got';
import {USER_AGENT, JOONCA_API_ENDPOINT, JOONCA_API_KEY} from 'src/config/env';

const client = got.extend({
  baseUrl: JOONCA_API_ENDPOINT,
  // responseType: 'json',
  json: true,
  headers: {
    Authorization: `ApiKey ${JOONCA_API_KEY}`,
    'User-Agent': USER_AGENT
  }
});

export default client;
