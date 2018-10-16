import {inspect} from 'util';
import express from 'express';
import {makeFetch} from 'supertest-fetch';
import createMongoInterface, {ObjectId} from '@mgcrea/mongodb-interface';

import user from './../src/models/user';
import group from './../src/models/group';
import router from './../src/routers/workers';

require('debug-utils').default();
const DB_NAME = 'test_core-users_workers';

const app = express();
app.use(express.json());
app.use(router);
app.use((err, req, res, next) => {
  if (err.name === 'MongoError' && err.code === 121) {
    res.status(422).end();
    return;
  }
  if (!err.status || err.status === 500) {
    console.log(inspect(err, {compact: true, colors: true, depth: Infinity, breakLength: Infinity}));
  }
  res.status(err.status || 500).end();
});
const mongo = createMongoInterface();
app.locals.mongo = mongo;

const fetch = makeFetch(app);

jest.setTimeout(10 * 1000);
beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModel(group);
  await mongo.loadModel(user);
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
      const reqBody = {username: '+33605226225', password: 'MyPassw0rd!'};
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
      const userFixture = {username: '+33605226225', validationCode: 1234, role: 'worker'};
      const createdUser = await mongo.model('User').insertOne(userFixture);
      const reqBody = {_id: createdUser.insertedId, validationCode: '1234'};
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
      const userFixture = {username: '+33605226225', validationCode: 1234, role: 'worker'};
      const createdUser = await mongo.model('User').insertOne(userFixture);
      const reqBody = {_id: new ObjectId(), validationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(404);
    });

    it('should return 403 when `validationCode` is invalid', async () => {
      const userFixture = {username: '+33605226225', validationCode: 1234, role: 'worker'};
      const createdUser = await mongo.model('User').insertOne(userFixture);
      const reqBody = {_id: createdUser.insertedId, validationCode: '0000'};
      await fetch('/workers/confirmSignUp', {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(403);
    });
  });
});
