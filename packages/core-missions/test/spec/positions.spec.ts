import {makeFetch} from 'supertest-fetch';
import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';
import {models as fileModels} from '@joonca/core-files';
import tmp from 'tmp';

import models from './../../src/models';
import router from './../../src/routers/positions';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...authModels, ...userModels, ...fileModels});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/positions', () => {
  afterEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({})
    ]);
  });

  describe('POST /positions', async () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User');
      const body = {...getFixture('position')};
      const res = await fetch(`/positions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it.only('should return 200 when payload is valid with a picture', async () => {
      const {_id: userId} = await insertFixture('User');
      const tmpFileName = tmp.fileSync({dir: '/tmp'}).name;
      const {uri, createdAt} = await insertFixture('File', {
        owner: userId,
        uri: `protected/${userId}/.tmp/workers/384a42652609635222c7c30321ae2528/picture.jpg`,
        path: tmpFileName.replace(/^\/tmp/, '')
      });
      const body = {...getFixture('position')};
      const res = await fetch(`/positions?$user=${userId}`, {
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

/*
  path: '/app/packages/storage-server/data/files/public/.tmp/positions/1bc82116a42e1744d301076c6fcd0bc7/picture.jpg',
  dest: '/app/packages/storage-server/data/files/public/positions/-CXmq09Dy/picture.jpg'
*/
