import {getDefaultHooks} from '@joonca/utils-queues';
import got from 'got';
import {PAPPERS_API_ENDPOINT, USER_AGENT} from 'src/config/env';
import log from 'src/utils/logger';

const name = 'Joonca';
const client = got.extend({
  prefixUrl: PAPPERS_API_ENDPOINT,
  responseType: 'json',
  headers: {
    'User-Agent': USER_AGENT
  },
  hooks: {
    ...getDefaultHooks({name, log})
  }
});

export default client;
