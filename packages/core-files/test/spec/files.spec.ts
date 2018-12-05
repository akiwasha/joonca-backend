import {inspect} from 'util';
import path from 'path';
import fs from 'fs';
import express from 'express';
import {makeFetch} from 'supertest-fetch';
import FormData from 'form-data';
import createMongoInterface, {ObjectId} from '@mgcrea/mongozest';
import {models as userModels} from '@joonca/core-users';

import {models} from './../../src';
import router from './../../src/routers/files';

import {Request, Response} from 'express';

const DB_NAME = getDbName(__filename);
const FIXTURES_PATH = path.resolve(__dirname, '..', 'fixtures');

// @TODO move to core-utils
const app = express();
app.use(express.json());
// Mock auth middleware
app.use((req, res, next) => {
  if (req.query.$user) {
    req.user = {_id: new ObjectId(req.query.$user)};
  }
  next();
});
app.use(router);
app.use((err: any, req: Request, res: Response, next: any) => {
  if (true || !err.status || err.status === 500) {
    console.log(inspect(err, {compact: true, colors: true, depth: Infinity, breakLength: Infinity}));
  }
  if (err.name === 'MongoError' && err.code === 121) {
    res.status(422).end();
    return;
  }
  res.status(err.status || 500).end();
});
const mongo = createMongoInterface();
app.locals.mongo = mongo;

const fetch = makeFetch(app);

jest.setTimeout(10 * 1000);

// Helpers

const insertUserFixture = async (payload = {}) => {
  const defaults = {username: '33612345678', role: 'worker'};
  return await mongo.model('User').insertOne({...defaults, ...payload});
};
const insertFileFixture = async (payload = {}) => {
  const filePath = `${FIXTURES_PATH}/image.jpg`;
  const objectId = new ObjectId();
  const defaults = {
    fileName: 'foo.jpg',
    originalFileName: 'bar.jpg',
    mimeType: 'image/jpeg',
    size: 86240,
    path: filePath,
    originalPath: filePath,
    level: 'private',
    status: 'active',
    uri: `private/${objectId}/foo.jpg`,
    owner: objectId,
    key: 'foo.jpg'
  };
  return await mongo.model('File').insertOne({...defaults, ...payload});
};

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, User: userModels.User});
});

afterAll(async () => {
  await mongo.disconnect();
});

describe('/files', () => {
  describe('POST /files/upload', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const {insertedId} = await insertUserFixture();
      const formData = new FormData();
      formData.append('file', fs.createReadStream(`${FIXTURES_PATH}/image.jpg`));
      formData.append('key', 'profile.jpg');
      formData.append('level', 'private');
      const res = await fetch(`/files/upload?$user=${insertedId}`, {
        method: 'post',
        body: formData
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(ObjectId.isValid(resBody._id)).toBeTruthy();
      expect(resBody.owner).toEqual(insertedId.toString());
    });

    // it('should return 401 when `user` is missing', async () => {
    //   const formData = new FormData();
    //   formData.append('file', fs.createReadStream(`${FIXTURES_PATH}/image.jpg`));
    //   const res = await fetch(`/files/upload`, {
    //     method: 'post',
    //     body: formData
    //   }).expect(401);
    // });

    // it('should return 422 when `reqBody` is invalid', async () => {
    //   const {insertedId} = await insertUserFixture();
    //   const formData = new FormData();
    //   formData.append('file', fs.createReadStream(`${FIXTURES_PATH}/image.jpg`));
    //   const res = await fetch(`/files/upload?$user=${insertedId}`, {
    //     method: 'post',
    //     body: formData
    //   }).expect(422);
    // });
  });

  describe('GET /files/:fileId/contents', () => {
    it('should return 200 when `fileId` is valid', async () => {
      const {insertedId} = await insertFileFixture();
      const res = await fetch(`/files/${insertedId}/contents`, {
        method: 'get'
      })
        .expect(200)
        .expect('content-type', 'image/jpeg');
      const resBody = await res.blob();
      expect(resBody.size).toEqual(86240);
      expect(resBody.type).toEqual('image/jpeg');
    });

    it('should return 404 when `fileId` is invalid', async () => {
      const invalidId = new ObjectId();
      const res = await fetch(`/files/${invalidId}/contents`, {
        method: 'get'
      }).expect(404);
    });
  });
});
