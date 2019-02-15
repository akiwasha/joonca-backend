import {makeFetch} from 'supertest-fetch';
import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';

import models from './../../src/models';
import router from './../../src/routers/missions';
import {createTestApp, getDbName} from './../utils';
import {queue as notificationsQueue} from './../../src/queues/notifications';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...authModels, ...userModels});
  await Promise.all([notificationsQueue.clean(0)]);
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
  await Promise.all([notificationsQueue.close()]);
});

describe('/missions', () => {
  afterEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({})
    ]);
  });

  describe('POST /missions', async () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User');
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const body = {...getFixture('mission'), organization: organizationId, position: positionId};
      const res = await fetch(`/missions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it('should return 422 when `organization` is missing', async () => {
      const {_id: userId} = await insertFixture('User');
      const {_id: positionId} = await insertFixture('Position');
      const body = {...getFixture('mission'), position: positionId};
      const res = await fetch(`/missions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });

    // it('should return 403 when `user` is invalid', async () => {
    //   const invalidId = new ObjectId();
    //   const reqBody = {user: invalidId, firstName: 'Olivier', lastName: 'Louvignes'};
    //   const res = await fetch(`/missions/createProfile?$user=${invalidId}`, {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(403);
    // });

    // it.only('should return 422 when `user` is valid but payload is invalid', async () => {
    //   const {insertedId} = await insertFixture('User');
    //   const reqBody = {firstName: 'Olivier'};
    //   const res = await fetch(`/missions/createProfile?$user=${insertedId}`, {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(422);
    // });
  });

  describe.only('POST /worker/missions/:_sid/apply', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_sid: missionSid} = await insertFixture('Mission', {position: positionId, organization: organizationId});
      const body = {};
      const res = await fetch(`/worker/missions/${missionSid}/apply?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });
});
