import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongodb-leaf';
import {models as userModels} from '@joonca/core-users';
import {values} from 'lodash';

import router from './../src/routers/workers';
import {createTestApp} from './utils/app';

const DB_NAME = 'test_core-users_workers';

const app = createTestApp({routers: [router]});
const {mongo, insertFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels(values(userModels));
});

afterAll(async () => {
  await mongo.disconnect();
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
    it.only('should return 200 when both `_id` and `verificationCode` are valid', async () => {
      const {_id} = await insertFixture('User', {verificationCode: 1234});
      const reqBody = {_id, verificationCode: '1234'};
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

    it('should return 404 when `_id` is invalid', async () => {
      const reqBody = {_id: new ObjectId(), verificationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(404);
    });

    it('should return 403 when `verificationCode` is invalid', async () => {
      const {_id} = await insertFixture('User', {verificationCode: 1234});
      const reqBody = {_id, verificationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(403);
    });
  });
});
