import path from 'path';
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
  console.dir(err);
  res.status(err.status || 500).end();
});
const mongo = createMongoInterface();
app.locals.mongo = mongo;

const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  // await db.dropDatabase();
  await mongo.loadModel(group);
  await mongo.loadModel(user);
});

afterAll(async () => {
  await mongo.disconnect();
});

describe('/users', () => {
  it('GET /users', async () => {
    const res = await fetch('/users')
      .expect(200)
      .expect('content-type', /^application\/json/);
    expect(await res.json()).toEqual([]);
  });

  it.only('POST /workers/signUp', async () => {
    const body = {username: '+33605226225'};
    const res = await fetch('/workers/signUp', {
      method: 'post',
      body: JSON.stringify(body),
      headers: {'Content-Type': 'application/json'}
    })
      .expect(200)
      .expect('content-type', /^application\/json/);
    // .expect({greeting: 'Hello!'});

    const resContent = await res.json();
    expect(Object.keys(resContent)).toMatchObject(['_id', 'username']);
    // expect(isObjectId(resContent._id)).toBeTruthy();
    expect(ObjectId.isValid(resContent._id)).toBeTruthy();
    expect(resContent.username).toEqual(body.username);
  });
});
