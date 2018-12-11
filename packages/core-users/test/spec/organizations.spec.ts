import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';
import {values} from 'lodash';
import tmp from 'tmp';

import models from './../../src/models';
import router from './../../src/routers/organizations';
import {models as fileModels} from '@joonca/core-files';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);
const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels(values({...models, ...fileModels}));
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/organizations', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });

  describe('POST /organizations', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: insertedUserId} = await insertFixture('User');
      const reqBody = getFixture('Organization.magenta', {ownedBy: insertedUserId});
      const res = await fetch(`/organizations?$user=${insertedUserId}`, {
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
});
