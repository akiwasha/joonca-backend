import got from 'got';
import {USER_AGENT, IVALIS_API_ENDPOINT, IVALIS_API_KEY} from 'src/config/env';
import log, {chalk} from 'src/utils/logger';

const SUCCESS_HTTP_STATUS_CODE_REGEX = /^2[0-9]{2}$/;

const name = 'Ivalis';
const client = got.extend({
  prefixUrl: IVALIS_API_ENDPOINT,
  responseType: 'json',
  headers: {
    'X-Api-Key': IVALIS_API_KEY,
    'User-Agent': USER_AGENT
  },
  hooks: {
    afterResponse: [
      (response, _retryWithMergedOptions) => {
        const {body, statusCode} = response;
        if (!SUCCESS_HTTP_STATUS_CODE_REGEX.test(`${statusCode}`)) {
          log.warn(
            `${name} API returned a non-200 statusCode=${chalk.yellow(`${statusCode}`)} with body=${chalk.green(body)}`
          );
        }
        // if (body && body.error) {
        //   const {code, message} = error;
        //   throw new Error()
        // }
        // No changes otherwise
        return response;
      }
    ],
    beforeRequest: [
      (requestOptions) => {
        const {method = '', href = ''} = requestOptions;
        log.debug(`About to ${chalk.magenta(method)} request to=${chalk.green(`"${href}"`)} using ${name} API`);
      }
    ]
  }
});

export default client;
