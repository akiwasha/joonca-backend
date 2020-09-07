import {getDefaultHooks} from '@joonca/utils-queues';
import got from 'got';
import {JOONCA_API_ENDPOINT, JOONCA_IVALIS_API_KEY, USER_AGENT} from 'src/config/env';
import log from 'src/utils/logger';

const name = 'Joonca';
const client = got.extend({
  prefixUrl: JOONCA_API_ENDPOINT,
  responseType: 'json',
  headers: {
    Authorization: `ApiKey ${JOONCA_IVALIS_API_KEY}`,
    'User-Agent': USER_AGENT
  },
  hooks: {
    ...getDefaultHooks({name, log})
  }
});

export default client;
