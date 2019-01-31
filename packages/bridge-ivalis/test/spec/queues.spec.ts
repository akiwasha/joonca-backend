import Queue from 'bull';
import Bluebird from 'bluebird';
import {omit, mapValues} from 'lodash';
import {queue as notificationsQueue, worker as notificationsWorker} from './../../src/queues/notifications';
import {queue as ordersQueue, worker as ordersWorker} from './../../src/queues/orders';

// d(notificationsQueue.clients[0]);

jest.mock('src/api/ivalis');
jest.mock('src/api/joonca');

beforeAll(() => Promise.all([notificationsQueue.clean(0), ordersQueue.clean(0)]));

afterAll(() => Promise.all([notificationsQueue.close(), ordersQueue.close()]));

afterEach(() => Promise.all([notificationsQueue.empty(), ordersQueue.empty()]));

describe('notificationsQueue', () => {
  it('should export functions', async () => {
    expect(typeof notificationsQueue).toEqual('object');
    expect(notificationsQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a pull job', () => {
    expect.assertions(3);
    return new Promise((resolve, reject) => {
      notificationsQueue.process('*', 1, notificationsWorker);
      notificationsQueue.on('completed', (job, data) => {
        expect(Object.keys(data)).toMatchSnapshot();
        expect(Object.keys(data.order)).toMatchSnapshot();
        expect(mapValues(data.order, order => omit(order, 'id', 'job.id'))).toMatchSnapshot();
        resolve();
      });
      notificationsQueue.on('failed', (job, err) => {
        reject(err);
      });
      notificationsQueue.add('fetch', {});
    });
  });
  // @TODO move to utils-queue
  // it('should handle a process failure', () => {
  //   expect.assertions(1);
  //   return new Promise((resolve, reject) => {
  //     notificationsQueue.process('*', 1, (job, done) => {
  //       done(new Error('SomeErrorMessage'));
  //     });
  //     notificationsQueue.on('completed', (job, data) => {
  //       reject();
  //     });
  //     notificationsQueue.on('failed', (job, err) => {
  //       expect(err.message).toEqual('SomeErrorMessage');
  //       resolve();
  //     });
  //     notificationsQueue.add('fetch', {});
  //   });
  // });
});

describe('ordersQueue', () => {
  it('should export functions', async () => {
    expect(typeof ordersQueue).toEqual('object');
    expect(ordersQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a pull job', () => {
    expect.assertions(1);
    return new Promise((resolve, reject) => {
      ordersQueue.process('*', 1, ordersWorker);
      ordersQueue.on('completed', (job, data) => {
        expect(Object.keys(data)).toMatchSnapshot();
        resolve();
      });
      ordersQueue.on('failed', (job, err) => {
        reject(err);
      });
      ordersQueue.add('create', {
        recordId: 'a0K1X0000000pgZUAQ'
      });
    });
  });
});

// describe.only('cli', () => {
//   it('should handle a pull job', () => {
//     // expect.assertions(3);
//     return new Promise((resolve, reject) => {
//       ordersQueue.process('*', 1, ordersWorker);
//       notificationsQueue.process('*', 1, notificationsWorker);
//       notificationsQueue.on('completed', (job, data) => {
//         const {name, id} = job;
//         d('notificationsQueue', {job: {name, id}, data});
//       });
//       ordersQueue.on('completed', (job, data) => {
//         const {name, id} = job;
//         d('ordersQueue', {job: {name, id}, data});
//         // resolve();
//       });
//       notificationsQueue.on('failed', (job, err) => {
//         reject(err);
//       });
//       notificationsQueue.add('fetch', {});
//     });
//   });
// });
