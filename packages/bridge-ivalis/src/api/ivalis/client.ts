import got, {Response} from 'got';
import {IVALIS_API_ENDPOINT, IVALIS_API_KEY, USER_AGENT} from 'src/config/env';
import log, {chalk, chalkJson} from 'src/utils/logger';

type UnknownObject = Record<string, unknown>;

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
        const {body, statusCode} = response as Response<UnknownObject>;
        if (!SUCCESS_HTTP_STATUS_CODE_REGEX.test(`${statusCode}`)) {
          log.warn(
            `${name} API returned a non-200 statusCode=${chalk.yellow(`${statusCode}`)} with body=${chalkJson(body)}`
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
