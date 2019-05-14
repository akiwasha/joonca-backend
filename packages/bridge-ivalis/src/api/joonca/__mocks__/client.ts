import {Response, GotInstance, GotJSONFn, GotUrl, GotJSONOptions, GotPromise} from 'got';
import {createResponse} from 'node-mocks-http';
import log, {chalk} from '@joonca/utils-logger';

const mockedGot: GotInstance<GotJSONFn> = {
  get: (url: GotUrl, options?: Partial<GotJSONOptions>): GotPromise<any> => {
    log.debug(`About to ${chalk.magenta('GET')} request to=${chalk.green(`"${url}"`)}`);
    // const res: Response<string> = createResponse();
    const res = {};
    res.body = {foo: 'bar'};
    return res;
  }
};

export default mockedGot;
