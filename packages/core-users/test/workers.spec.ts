import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongodb-leaf';

import {User, Group, Worker} from './../src/models';
import router from './../src/routers/workers';
import {createTestApp} from './utils/app';

const DB_NAME = 'test_core-users_workers';

const app = createTestApp({routers: [router]});
const {mongo, insertFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModel(Group);
  await mongo.loadModel(User);
  await mongo.loadModel(Worker);
});

afterAll(async () => {
  await mongo.disconnect();
});

describe('/workers', () => {
  // it('GET /users', async () => {
  //   const res = await fetch('/users')
  //     .expect(200)
  //     .expect('content-type', /^application\/json/);
  //   expect(await res.json()).toEqual([]);
  // });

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
    it('should return 200 when both `_id` and `validationCode` are valid', async () => {
      const {insertedId} = await insertFixture('User', {validationCode: 1234});
      const reqBody = {_id: insertedId, validationCode: '1234'};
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
      const reqBody = {_id: new ObjectId(), validationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(404);
    });

    it('should return 403 when `validationCode` is invalid', async () => {
      const {insertedId} = await insertFixture('User', {validationCode: 1234});
      const reqBody = {_id: insertedId, validationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(403);
    });
  });

  describe('POST /workers/createProfile', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {insertedId} = await insertFixture('User');
      const reqBody = {
        email: 'olouvignes@gmail.com',
        phoneNumber: '+33612345678',
        firstName: 'Olivier',
        lastName: 'Louvignes',
        nationality: 'FRA',
        gender: 'male'
      };
      const res = await fetch(`/workers/createProfile?$user=${insertedId}`, {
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
      expect(resBody.nModified).toEqual(0);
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
      const {insertedId} = await insertFixture('User');
      const reqBody = {firstName: 'Olivier'};
      const res = await fetch(`/workers/createProfile?$user=${insertedId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });
});
