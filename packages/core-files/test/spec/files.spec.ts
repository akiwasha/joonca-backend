import fs from 'fs';
import {makeFetch} from 'supertest-fetch';
import FormData from 'form-data';
import {ObjectId} from '@mongozest/core';
import {models as authModels} from '@joonca/core-auth';
import {models as usersModels} from '@joonca/core-users';

import {models} from './../../src';
import router from './../../src/routers/files';
import {createTestApp, getDbName, path as FIXTURES_PATH} from './../utils';

jest.mock('src/utils/file');

const DB_NAME = getDbName(__filename);
const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...authModels, ...usersModels, ...models});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/files', () => {
  let insertedUserId;
  beforeAll(async () => {
    const {_id} = await insertFixture('user.fmarchal');
    insertedUserId = _id;
  });

  describe('POST /files/upload', () => {
    it('should return 200 when `reqBody` is valid', async () => {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(`${FIXTURES_PATH}/files/image.jpg`));
      formData.append('key', 'profile.jpg');
      formData.append('level', 'private');
      const res = await fetch(`/files/upload?$user=${insertedUserId}`, {
        method: 'post',
        body: formData
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(ObjectId.isValid(resBody._id)).toBeTruthy();
      expect(resBody.owner).toEqual(insertedUserId.toString());
    });
    it('should return 200 when `reqBody` is valid for replacing', async () => {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(`${FIXTURES_PATH}/files/image2.jpg`));
      formData.append('key', 'profile.jpg');
      formData.append('level', 'private');
      const res = await fetch(`/files/upload?$user=${insertedUserId}`, {
        method: 'post',
        body: formData
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(ObjectId.isValid(resBody._id)).toBeTruthy();
      expect(resBody.owner).toEqual(insertedUserId.toString());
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
      const {_id: insertedFileId} = await insertFixture('file.existingFile', {
        owner: insertedUserId,
        uri: `private/${insertedUserId}/foo.jpg`
      });
      const res = await fetch(`/files/${insertedFileId}/contents`, {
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

  describe('POST /files/:fileId/activate', () => {
    it('should return 200 when `fileId` is valid', async () => {
      const {_id: insertedFileId} = await insertFixture('file.userPicture', {
        owner: insertedUserId,
        uri: '.tmp/foo.jpg'
      });
      const res = await fetch(`/files/${insertedFileId}/activate?id=FXINIGO1p2`, {
        method: 'post'
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it('should return 200 when even if `key` is already used', async () => {
      const {_id: existingFileId} = await insertFixture('file.existingFile', {
        owner: insertedUserId,
        uri: `protected/${insertedUserId}/users/FXINIGO1p2/picture.jpg`,
        key: 'users/FXINIGO1p2/picture.jpg'
      });
      const {_id: insertedFileId} = await insertFixture('file.userPicture', {
        owner: insertedUserId,
        uri: '.tmp/foo.jpg'
      });
      const res = await fetch(`/files/${insertedFileId}/activate?id=FXINIGO1p2`, {
        method: 'post'
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it('should return 404 when `fileId` is invalid', async () => {
      const invalidId = new ObjectId();
      const res = await fetch(`/files/${invalidId}/contents`, {
        method: 'get'
      }).expect(404);
    });
  });
});
