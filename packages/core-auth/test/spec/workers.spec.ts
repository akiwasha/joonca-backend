import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';
import {models as userModels} from '@joonca/core-users';
import {values} from 'lodash';

import models from '../../src/models';
import router from './../../src/routers/workers';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...userModels});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/workers', () => {
  describe('POST /workers/signUp', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const reqBody = {username: '+33612345678', password: 'MyPassw0rd!'};
      const res = await fetch('/workers/signUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchObject(['_id', 'username']);
      expect(ObjectId.isValid(resBody._id)).toBeTruthy();
      expect(resBody.username).toEqual(reqBody.username);
    });
    it('should return 422 when `reqBody` is invalid', async () => {
      const reqBody = {username: 123};
      await fetch('/workers/signUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });

  describe('POST /workers/confirmSignUp', () => {
    it('should return 200 when both `username` and `verificationCode` are valid', async () => {
      const {username} = await insertFixture('User', {username: '+33600000001', verificationCode: '1234'});
      const reqBody = {username, verificationCode: '1234'};
      const res = await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchObject(['ok', 'n', 'nModified']);
      expect(resBody.ok).toEqual(1);
      expect(resBody.n).toEqual(1);
      expect(resBody.nModified).toEqual(1);
    });

    it('should return 404 when `username` is invalid', async () => {
      const reqBody = {username: 'anonymous', verificationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(404);
    });

    it('should return 403 when `verificationCode` is invalid', async () => {
      const {username} = await insertFixture('User', {username: '+33600000002', verificationCode: '1234'});
      const reqBody = {username, verificationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(403);
    });
  });
});
