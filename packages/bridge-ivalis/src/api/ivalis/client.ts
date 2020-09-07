import {getDefaultHooks} from '@joonca/utils-queues';
import got from 'got';
import {IVALIS_API_ENDPOINT, IVALIS_API_KEY, USER_AGENT} from 'src/config/env';
import log from 'src/utils/logger';

const name = 'Ivalis';
const client = got.extend({
  prefixUrl: IVALIS_API_ENDPOINT,
  responseType: 'json',
  headers: {
    'X-Api-Key': IVALIS_API_KEY,
    'User-Agent': USER_AGENT
  },
  hooks: {
    ...getDefaultHooks({name, log})
  }
});

export default client;
