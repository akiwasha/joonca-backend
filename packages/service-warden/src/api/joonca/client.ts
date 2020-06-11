import got from 'got';
import {USER_AGENT, JOONCA_API_ENDPOINT, JOONCA_ADMIN_API_KEY} from 'src/config/env';
import log, {chalk} from 'src/utils/logger';

const name = 'Joonca';
const client = got.extend({
  prefixUrl: JOONCA_API_ENDPOINT,
  responseType: 'json',
  headers: {
    Authorization: `ApiKey ${JOONCA_ADMIN_API_KEY}`,
    'User-Agent': USER_AGENT
  },
  hooks: {
    afterResponse: [
      (response, _retryWithMergedOptions) => {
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
      (requestOptions) => {
        const {method = '', pathname = ''} = requestOptions;
        log.debug(`About to ${chalk.magenta(method)} request to=${chalk.green(`"${pathname}"`)} using ${name} API`);
      }
    ]
  }
});

export default client;
