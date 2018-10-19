import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongodb-leaf';

import {User, Group, Worker} from './../src/models';
import router from './../src/routers/users';
import {createTestApp} from './utils/app';

const DB_NAME = 'test_core-users_users';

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

describe('/users', () => {
  describe('POST /users/signIn', () => {
    it.only('should return 200 when `reqBody` is valid', async () => {
      const {insertedId} = await insertFixture('User');
      const reqBody = {username: '+33612345678', password: 'MyPassw0rd!'};
      const res = await fetch('/users/signIn', {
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
    it('should return 401 when `reqBody` is invalid', async () => {
      const reqBody = {username: 123};
      await fetch('/workers/signUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });

  // describe('POST /workers/signUp', () => {
  //   it('should return 200 when `reqBody` is valid', async () => {
  //     const reqBody = {username: '+33612345678', password: 'MyPassw0rd!'};
  //     const res = await fetch('/workers/signUp', {
  //       method: 'post',
  //       body: JSON.stringify(reqBody),
  //       headers: {'Content-Type': 'application/json'}
  //     })
  //       .expect(200)
  //       .expect('content-type', /^application\/json/);
  //     const resBody = await res.json();
  //     expect(Object.keys(resBody)).toMatchObject(['_id', 'username']);
  //     expect(ObjectId.isValid(resBody._id)).toBeTruthy();
  //     expect(resBody.username).toEqual(reqBody.username);
  //   });
  //   it('should return 422 when `reqBody` is invalid', async () => {
  //     const reqBody = {username: 123};
  //     await fetch('/workers/signUp', {
  //       method: 'post',
  //       body: JSON.stringify(reqBody),
  //       headers: {'Content-Type': 'application/json'}
  //     }).expect(422);
  //   });
  // });
});
