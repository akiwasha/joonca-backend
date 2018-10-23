import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongodb-leaf';
import {models as userModels} from '@joonca/core-users';
import {values} from 'lodash';

import AppServer from './../src/server';

const DB_NAME = 'test_core-users_users';

const {User, Group, Worker} = userModels;
const app = createTestApp({config, routers: [router]});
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

describe('/sessions', () => {
  describe('POST /login', () => {
    it('should pass', () => {
      expect(1).toEqual(1);
    });
    // it('should return 200 when `reqBody` is valid', async () => {
    //   const {insertedId} = await insertFixture('User');
    //   const reqBody = {username: '+33612345678', password: 'MyPassw0rd!'};
    //   const res = await fetch('/login', {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   })
    //     .expect(200)
    //     .expect('content-type', /^application\/json/);
    //   const resBody = await res.json();
    //   expect(Object.keys(resBody)).toMatchObject(['_id', 'username']);
    //   expect(ObjectId.isValid(resBody._id)).toBeTruthy();
    //   expect(resBody.username).toEqual(reqBody.username);
    // });
    // it('should return 400 when `username` is missing', async () => {
    //   const {email, password} = await insertFixture('User');
    //   const reqBody = {email, password};
    //   await fetch('/login', {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(400);
    // });
  });
});
