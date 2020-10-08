/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import {chalk, chalkJson, Logger} from '@joonca/utils-logger';
import {Hooks, Response} from 'got';

type Props = {
  name: string;
  log: Logger;
};
export const getDefaultHooks: ({name, log}: Props) => Hooks = ({name, log}) => ({
  // afterResponse: [
  //   (response, _retryWithMergedOptions) => {
  //     const {body, statusCode} = response;
  //     if (statusCode !== 200) {
  //       log.warn(
  //         `${name} API returned a non 200 statusCode=${chalk.yellow(`${statusCode}`)} with body=${chalk.green(body)}`
  //       );
  //     }
  //     // No changes otherwise
  //     return response;
  //   }
  // ],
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
});
