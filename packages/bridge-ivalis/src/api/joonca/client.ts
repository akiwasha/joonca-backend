import got from 'got';
import {JOONCA_API_ENDPOINT, JOONCA_API_KEY} from 'src/config/env';
import {name, version} from './../../../package.json';

d({JOONCA_API_ENDPOINT});
const client = got.extend({
  baseUrl: JOONCA_API_ENDPOINT,
  // responseType: 'json',
  json: true,
  headers: {
    Authorization: `ApiKey ${JOONCA_API_KEY}`,
    'User-Agent': `${name}@${version}`
  }
});

export default client;
