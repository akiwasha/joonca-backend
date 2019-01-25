import got from 'got';
import {IVALIS_API_ENDPOINT, IVALIS_API_KEY} from 'src/config/env';
import {name, version} from './../../../package.json';

const client = got.extend({
  baseUrl: IVALIS_API_ENDPOINT,
  // responseType: 'json',
  json: true,
  headers: {
    'X-Api-Key': IVALIS_API_KEY,
    'User-Agent': `${name}@${version}`
  }
});

export default client;
