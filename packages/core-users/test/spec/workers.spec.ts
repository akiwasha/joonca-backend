import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';
import tmp from 'tmp';

import {models as fileModels} from '@joonca/core-files';
import models from './../../src/models';
import router from './../../src/routers/workers';
import {createTestApp} from './../utils/app';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...fileModels});
});

afterAll(async () => {
  await mongo.disconnect();
});

describe('/workers', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });

  describe('POST /workers/createProfile', () => {
    it.only('should return 200 when both `user` and payload are valid', async () => {
      const {_id: insertedUserId} = await insertFixture('User');
      const tmpFileName = tmp.fileSync({dir: '/tmp'}).name;
      const {uri, createdAt} = await insertFixture('File', {
        owner: insertedUserId,
        uri: `protected/${insertedUserId}/.tmp/workers/384a42652609635222c7c30321ae2528/picture.jpg`,
        path: tmpFileName.replace(/^\/tmp/, '')
      });
      const reqBody = {
        ...getFixture('Worker'),
        avatar: `${uri}?t=${createdAt.getTime()}`
      };
      const res = await fetch(`/workers/createProfile?$user=${insertedUserId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(resBody.avatar).toEqual(
        `protected/${insertedUserId}/workers/${resBody._sid}/picture.jpg?t=${new Date(createdAt).getTime()}`
      );
    });

    it('should return 401 when `user` is missing', async () => {
      const reqBody = {firstName: 'Olivier', lastName: 'Louvignes'};
      const res = await fetch(`/workers/createProfile`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(401);
    });

    it('should return 403 when `user` is invalid', async () => {
      const invalidId = new ObjectId();
      const reqBody = {user: invalidId, firstName: 'Olivier', lastName: 'Louvignes'};
      const res = await fetch(`/workers/createProfile?$user=${invalidId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(403);
    });

    it('should return 422 when `user` is valid but payload is invalid', async () => {
      const {_id} = await insertFixture('User');
      const reqBody = {firstName: 'Olivier'};
      const res = await fetch(`/workers/createProfile?$user=${insertedId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });
});
