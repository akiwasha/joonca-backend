import Queue from 'bull';
import {queue, worker} from './../../src/queues/emails';

jest.mock('src/api/joonca');

beforeAll(() => Promise.all([queue.clean(0)]));
afterAll(() => Promise.all([queue.close()]));

afterEach(() => Promise.all([queue.empty()]));

describe('missionsQueue', () => {
  it('should export functions', async () => {
    expect(typeof queue).toEqual('object');
    expect(queue instanceof Queue).toBeTruthy();
  });
  it('should handle a "notifyApplicationCreate" job', async () => {
    expect.assertions(1);

    await new Promise((resolve, reject) => {
      queue.process('*', 1, worker);
      queue.on('completed', (job, data) => {
        expect(Object.keys(data)).toMatchSnapshot();
        resolve();
      });
      queue.on('failed', (job, err) => {
        reject(err);
      });

      queue.add('notifyApplicationCreate', {applicationSid: 'FLpMP05wo'});
    });
  });
});
