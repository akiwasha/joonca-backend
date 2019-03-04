import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';
import {values, without} from 'lodash';

import config from './../../src/config/app';
import models from '../../src/models';
import router from './../../src/routers/sessions';
import {models as userModels} from '@joonca/core-users';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);
const app = createTestApp({config, routers: [router]});
const {mongo, redis, insertFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await redis.flushdb();
  await mongo.loadModels({...models, ...userModels});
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
    it('should return 200 when signing in with `email`', async () => {
      const {email} = await insertFixture('User', {isVerified: true});
      const reqBody = {email, password: 'MyPassw0rd!'};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/)
        .expect('set-cookie', /^connect\.sid=/);
    });
    it('should return 400 when payload is missing auth key', async () => {
      const {email} = await insertFixture('User');
      const reqBody = {foo: email, password: 'MyPassw0rd!'};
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
    it('should return 403 when user is inactive/blocked', async () => {
      const {username} = await insertFixture('User', {isBlocked: true});
      const reqBody = {username, password: 'MyPassw0rd!'};
      await fetch('/login', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(403);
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
  });

  describe('GET /sessions', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const {_id: insertedUserId} = await insertFixture('User', {role: 'admin', isVerified: true});
      const res = await fetch(`/sessions?$user=${insertedUserId}`, {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Array.isArray(resBody)).toBeTruthy();
      expect(resBody.length > 0).toBeTruthy();
      expect(without(Object.keys(resBody[0]), 'passport')).toMatchSnapshot();
    });
  });
});
