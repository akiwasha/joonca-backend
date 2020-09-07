import got from 'got';
import {USER_AGENT, JOONCA_API_ENDPOINT, JOONCA_IVALIS_API_KEY} from 'src/config/env';
import log, {chalk, chalkJson} from 'src/utils/logger';
import type {Response} from 'got';

const name = 'Joonca';
const client = got.extend({
  prefixUrl: JOONCA_API_ENDPOINT,
  responseType: 'json',
  headers: {
    Authorization: `ApiKey ${JOONCA_IVALIS_API_KEY}`,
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
        const {method = '?', url = '?'} = requestOptions;
        log.debug(`${name} API is about to request "${chalk.magenta(method)}:${chalk.green(url)}"`);
      }
    ],
    beforeError: [
      (error) => {
        const {response = {} as Response, options} = error;
        const {method = '?', url = '?'} = options;
        const {statusCode = '?', body = {}} = response;
        log.warn(
          `${name} API encountered a ${chalk.magenta(statusCode)}-code error from request "${chalk.magenta(
            method
          )}:${chalk.green(url)}", body=${chalkJson(body)}`
        );
        return error;
      }
    ]
  }
});

export default client;
