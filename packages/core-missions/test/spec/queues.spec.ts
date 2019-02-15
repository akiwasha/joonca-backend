import Queue from 'bull';
import {omit, mapValues} from 'lodash';
import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';

import models from './../../src/models';
import {createTestApp, getDbName} from './../utils';
import {queue as notificationsQueue, worker as notificationsWorker} from './../../src/queues/notifications';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: []});
const {mongo, redis, insertFixture, getFixture} = app.locals;
// const fetch = makeFetch(app);

// Databases

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...authModels, ...userModels});
  // await notificationsQueue.locals.mongo.loadModels({...models, ...authModels, ...userModels});
  await Promise.all([notificationsQueue.clean(0)]);
});

afterAll(async () => {
  await Promise.all([notificationsQueue.close(), app.close()]);
});

afterEach(async () => {
  await Promise.all([notificationsQueue.empty()]);
});

describe('notificationsQueue', () => {
  it('should export functions', async () => {
    expect(typeof notificationsQueue).toEqual('object');
    expect(notificationsQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a "notifyApplicationCreate" job', async () => {
    expect.assertions(1);

    const {_id: userId} = await insertFixture('User.admin');
    const {_id: workerUserId} = await insertFixture('User.worker');
    const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: workerUserId});
    const {_id: positionId} = await insertFixture('Position');
    const {_id: organizationId} = await insertFixture('Organization.magenta');
    const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
      position: positionId,
      organization: organizationId
    });
    const {_sid: applicationSid} = await insertFixture('Application', {
      worker: workerId,
      user: workerUserId,
      mission: missionId,
      position: positionId,
      organization: organizationId
    });

    await new Promise((resolve, reject) => {
      notificationsQueue.process('*', 1, notificationsWorker);
      notificationsQueue.on('completed', (job, data) => {
        expect(Object.keys(data)).toMatchSnapshot();
        resolve();
      });
      notificationsQueue.on('failed', (job, err) => {
        reject(err);
      });

      notificationsQueue.add('notifyApplicationCreate', {applicationSid: applicationSid});
    });
  });
});
