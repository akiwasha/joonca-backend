import {getDefaultHooks} from '@joonca/utils-queues';
import got from 'got';
import {INSEE_API_CONSUMER_ACCESS_TOKEN, INSEE_API_ENDPOINT, USER_AGENT} from 'src/config/env';
import log from 'src/utils/logger';

const name = 'Joonca';
const client = got.extend({
  prefixUrl: INSEE_API_ENDPOINT,
  responseType: 'json',
  headers: {
    Authorization: `Bearer ${INSEE_API_CONSUMER_ACCESS_TOKEN}`,
    'User-Agent': USER_AGENT
  },
  hooks: {
    ...getDefaultHooks({name, log})
  }
});

export default client;
