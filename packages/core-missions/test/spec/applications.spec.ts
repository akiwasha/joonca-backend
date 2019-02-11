import {makeFetch} from 'supertest-fetch';
import {isPlainObject} from 'lodash';
import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';

import models from './../../src/models';
import router from './../../src/routers/applications';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...authModels, ...userModels});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/applications', () => {
  afterEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Worker').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({})
    ]);
  });

  describe('GET /worker/applications', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_id: applicationId} = await insertFixture('Application', {
        worker: workerId,
        user: userId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      const body = {};
      const res = await fetch(`/worker/applications?$user=${userId}`, {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Array.isArray(resBody)).toBeTruthy();
      expect(resBody.length).toEqual(1);
      // expect(omit(resBody[0], '_id', 'mission', 'position', 'organization')).toMatchSnapshot();
    });
  });

  describe('POST /worker/applications/:_sid/cancel', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_sid: applicationSid} = await insertFixture('Application', {
        worker: workerId,
        user: userId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      const body = {};
      const res = await fetch(`/worker/applications/${applicationSid}/cancel?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(isPlainObject(resBody)).toBeTruthy();
      expect(resBody).toMatchSnapshot();
    });
  });

  describe('POST /missions/:mission/applications/:_sid/accept', () => {
    it('should return 200 when payload is valid', async () => {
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
        organization: organizationId,
        workerStatus: 'applying'
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/applications/${applicationSid}/accept?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(isPlainObject(resBody)).toBeTruthy();
      expect(resBody).toMatchSnapshot();
    });
  });

  describe('POST /missions/:mission/applications/:_sid/reject', () => {
    it('should return 200 when payload is valid', async () => {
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
        organization: organizationId,
        workerStatus: 'applying'
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/applications/${applicationSid}/reject?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(isPlainObject(resBody)).toBeTruthy();
      expect(resBody).toMatchSnapshot();
    });
  });
});
