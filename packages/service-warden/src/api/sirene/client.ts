import {RequestOptions} from 'https';
import got, {Response, RetryFunction} from 'got';
import {USER_AGENT, INSEE_API_ENDPOINT, INSEE_API_CONSUMER_ACCESS_TOKEN} from 'src/config/env';
import log, {chalk} from '@joonca/utils-logger';

const name = 'Joonca';
const client = got.extend({
  baseUrl: INSEE_API_ENDPOINT,
  // responseType: 'json',
  json: true,
  headers: {
    Authorization: `Bearer ${INSEE_API_CONSUMER_ACCESS_TOKEN}`,
    'User-Agent': USER_AGENT
  },
  hooks: {
    afterResponse: [
      (response: Response<string>, retryWithMergedOptions: RetryFunction) => {
        const {body, statusCode} = response;
        if (statusCode !== 200) {
          log.warn(
            `${name} API returned a non 200 statusCode=${chalk.yellow(`${statusCode}`)} with body=${chalk.green(body)}`
          );
        }
        // No changes otherwise
        return response;
      }
    ],
    beforeRequest: [
      (requestOptions: RequestOptions) => {
        const {method = '', href = ''} = requestOptions;
        log.debug(`About to ${chalk.magenta(method)} request to=${chalk.green(`"${href}"`)} using ${name} API`);
      }
    ]
  }
});

export default client;
