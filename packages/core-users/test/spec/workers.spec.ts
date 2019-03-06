import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';
import tmp from 'tmp';
import {models as authModels} from '@joonca/core-auth';
import {models as fileModels} from '@joonca/core-files';
import {models as missionsModels} from '@joonca/core-missions';

import models from './../../src/models';
import router from './../../src/routers/workers';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);
const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...authModels, ...fileModels, ...missionsModels, ...models});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/workers', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });

  describe('POST /workers', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const reqBody = getFixture('worker.olouvignes', {user: userId});
      const res = await fetch(`/workers?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });

  describe('POST /workers/createProfile', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const reqBody = getFixture('worker.createProfile');
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it.only('should return 200 with a profile picture', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const tmpFileName = tmp.fileSync({dir: '/tmp'}).name;
      const {uri, createdAt} = await insertFixture('File', {
        owner: userId,
        uri: `protected/${userId}/.tmp/workers/384a42652609635222c7c30321ae2528/picture.jpg`,
        path: tmpFileName.replace(/^\/tmp/, '')
      });
      const reqBody = {
        ...getFixture('worker.createProfile'),
        avatar: `${uri}?t=${createdAt.getTime()}`
      };
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      // expect(resBody.avatar).toEqual(
      //   `protected/${userId}/workers/${resBody._sid}/picture.jpg?t=${new Date(createdAt).getTime()}`
      // );
    });

    it('should return 422 when `user` is valid but payload is invalid', async () => {
      const {_id: userId} = await insertFixture('User');
      const reqBody = {gender: 'male'};
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });

  describe('POST /workers/updateProfile', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const {_id: workerId} = await insertFixture('worker.olouvignes', {user: userId});
      const reqBody = getFixture('worker.updateProfile');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });

  describe('DELETE /workers/:_sid', () => {
    it('should return 200', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('user.worker');
      const {_id: workerId, _sid: workerSid} = await insertFixture('worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_id: applicationId} = await insertFixture('Application', {
        worker: workerId,
        user: userId,
        mission: missionId,
        position: positionId,
        organization: organizationId,
        clientStatus: 'accepted'
      });
      const res = await fetch(`/workers/${workerSid}?$user=${adminUserId}`, {
        method: 'delete',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const worker = await mongo.model('Worker').findById(workerId);
      expect(worker).toEqual(null);
      const applications = await mongo.model('Application').find({worker: workerId});
      expect(applications).toEqual([]);
    });
  });
});
