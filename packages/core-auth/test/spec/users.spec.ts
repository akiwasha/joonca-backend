import {models as fileModels} from '@joonca/core-files';
import {models as missionModels} from '@joonca/core-missions';
import {models as userModels} from '@joonca/core-users';
import {values} from 'lodash';
import {makeFetch} from 'supertest-fetch';
import tmp from 'tmp';
import models from '../../src/models';
import router from '../../src/routers/users';
import {createTestApp, getDbName} from '../../test/utils';
import config from './../../src/config/app';

const DB_NAME = getDbName(__filename);
const app = createTestApp({
  config: (app) => {
    app.use((req, res, next) => {
      req.bypassAuth = true;
      next();
    });
    config(app);
  },
  routers: [router]
});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels(values({...models, ...userModels, ...missionModels, ...fileModels}));
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/users', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });

  describe('POST /users', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const reqBody = {
        ...getFixture('user.fmarchal')
      };
      const res = await fetch(`/users?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it('should support avatar upload', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const tmpFileName = tmp.fileSync({tmpdir: '/tmp'}).name;
      const {uri, createdAt} = await insertFixture('File', {
        owner: userId,
        uri: `protected/${userId}/.tmp/workers/384a42652609635222c7c30321ae2528/picture`,
        path: tmpFileName.replace(/^\/tmp/, '')
      });
      const reqBody = {
        avatar: `${uri}?t=${createdAt.getTime()}`
      };
      const res = await fetch(`/users/${userId}?$user=${userId}`, {
        method: 'patch',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(resBody.avatar).toEqual(
        `protected/${userId}/users/${resBody._sid}/picture.jpeg?t=${new Date(createdAt).getTime()}`
      );
    });
  });

  describe('DELETE /users/:_sid', () => {
    it('should return 200', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId, _sid: userSid} = await insertFixture('user.worker');
      const {_id: workerId, _sid: workerSid} = await insertFixture('worker.olouvignes', {user: userId});
      const res = await fetch(`/users/${userSid}?$user=${adminUserId}`, {
        method: 'delete',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const user = await mongo.model('User').findById(userId);
      expect(user).toEqual(null);
      const worker = await mongo.model('Worker').findById(workerId);
      expect(worker).toEqual(null);
    });
  });
});
