import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';
import {models as userModels} from '@joonca/core-users';
import {values} from 'lodash';

import config from './../../src/config/app';
import router from './../../src/routers/sessions';
import {createTestApp} from './../utils/app';

const DB_NAME = getDbName(__filename);

const {User, Group, Worker} = userModels;
const app = createTestApp({config, routers: [router]});
const {mongo, redis, insertFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels(values(userModels));
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/sessions', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });
  describe('POST /login', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const {username} = await insertFixture('User', {isVerified: true});
      const reqBody = {username, password: 'MyPassw0rd!'};
      const res = await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/)
        .expect('set-cookie', /^connect\.sid=/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const {user} = resBody;
      expect(ObjectId.isValid(user._id)).toBeTruthy();
      expect(user.username).toEqual(reqBody.username);
    });
    it('should return 400 when `username` is missing', async () => {
      const {email} = await insertFixture('User');
      const reqBody = {email, password: 'MyPassw0rd!'};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(400);
    });
    it('should return 401 when `username` is invalid', async () => {
      await insertFixture('User');
      const reqBody = {username: '+11612345678', password: 'MyPassw0rd!'};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(401);
    });
    it('should return 401 when `password` is invalid', async () => {
      const {username} = await insertFixture('User');
      const reqBody = {username, password: 'BadPassw0rd!'};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(401);
    });
    it('should return 401 when user is inactive/blocked', async () => {
      const {username} = await insertFixture('User', {isBlocked: true});
      const reqBody = {username, password: 'MyPassw0rd!'};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(401);
    });
    it('should return 401 when user is not verified', async () => {
      const {username, password} = await insertFixture('User', {isVerified: false});
      const reqBody = {username, password};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(401);
    });
  });
  describe('POST /logout', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const {username} = await insertFixture('User', {isVerified: true});
      const reqBody = {username, password: 'MyPassw0rd!'};
      const res = await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/)
        .expect('set-cookie', /^connect\.sid=/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const {user} = resBody;
      expect(ObjectId.isValid(user._id)).toBeTruthy();
      expect(user.username).toEqual(reqBody.username);
    });
    // it('should return 400 when `username` is missing', async () => {
    //   const {email} = await insertFixture('User');
    //   const reqBody = {email, password: 'MyPassw0rd!'};
    //   await fetch('/login', {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(400);
    // });
    // it('should return 401 when `username` is invalid', async () => {
    //   await insertFixture('User');
    //   const reqBody = {username: '+11612345678', password: 'MyPassw0rd!'};
    //   await fetch('/login', {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(401);
    // });
  });
  describe.only('GET /sessions', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const res = await fetch(`/sessions?$user=${new ObjectId()}`, {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/)
      const resBody = await res.json();
      d(resBody);
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
    // it('should return 400 when `username` is missing', async () => {
    //   const {email} = await insertFixture('User');
    //   const reqBody = {email, password: 'MyPassw0rd!'};
    //   await fetch('/login', {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(400);
    // });
    // it('should return 401 when `username` is invalid', async () => {
    //   await insertFixture('User');
    //   const reqBody = {username: '+11612345678', password: 'MyPassw0rd!'};
    //   await fetch('/login', {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(401);
    // });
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
