import {RequestOptions} from 'https';
import got, {Response, RetryFunction} from 'got';
import {USER_AGENT, JOONCA_API_ENDPOINT, JOONCA_IVALIS_API_KEY} from 'src/config/env';
import log, {chalk} from '@joonca/utils-logger';

const name = 'Joonca';
const client = got.extend({
  baseUrl: JOONCA_API_ENDPOINT,
  // responseType: 'json',
  json: true,
  headers: {
    Authorization: `ApiKey ${JOONCA_IVALIS_API_KEY}`,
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
