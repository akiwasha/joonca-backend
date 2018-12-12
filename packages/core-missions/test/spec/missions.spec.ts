import {makeFetch} from 'supertest-fetch';
import {values} from 'lodash';
import {ObjectId} from '@mgcrea/mongozest';

import models from './../../src/models';
import {models as userModels} from '@joonca/core-users';
import router from './../../src/routers/missions';
import {createTestApp, getDbName} from './../utils';
import {mission as missionFixture} from './../utils/fixtures';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...userModels});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/missions', () => {
  afterEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({})
    ]);
  });

  describe('POST /missions', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User');
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const body = {...missionFixture, organization: organizationId, position: positionId};
      const res = await fetch('/missions', {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    // it('should return 401 when `user` is missing', async () => {
    //   const reqBody = {firstName: 'Olivier', lastName: 'Louvignes'};
    //   const res = await fetch(`/missions/createProfile`, {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(401);
    // });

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
});
