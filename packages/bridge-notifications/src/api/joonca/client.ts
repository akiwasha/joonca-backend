import {getDefaultHooks} from '@joonca/utils-queues';
import got from 'got';
import {JOONCA_ADMIN_API_KEY, JOONCA_API_ENDPOINT, USER_AGENT} from 'src/config/env';
import log from 'src/utils/logger';

const name = 'Joonca';
const client = got.extend({
  prefixUrl: JOONCA_API_ENDPOINT,
  responseType: 'json',
  headers: {
    Authorization: `ApiKey ${JOONCA_ADMIN_API_KEY}`,
    'User-Agent': USER_AGENT
  },
  hooks: {
    ...getDefaultHooks({name, log})
  }
});

export default client;

//foo
