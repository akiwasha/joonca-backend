import {models as userModels} from '@joonca/core-users';
import {models as missionModels} from '@joonca/core-missions';
import {omit, values} from 'lodash';
import {makeFetch} from 'supertest-fetch';
import config from '../../src/config/app';
import models from '../../src/models';
import routers from '../../src/routers';
import {createTestApp, getDbName} from '../utils';

const DB_NAME = getDbName(__filename);
const app = createTestApp({config, routers: values(routers)});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...userModels, ...missionModels});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('Client', () => {
  // afterEach(async () => {
  //   await Promise.all([mongo.model('User').deleteMany({}), mongo.model('Device').deleteMany({})]);
  // });
  describe('register', () => {
    // First checkIn device
    // @TODO
    describe('@TODO', () => {
      it('should write tests', async () => {
        expect(true).toBeTruthy();
      });
    });
    describe('POST /clients/signUp', () => {
      it('should return 200 when payload is valid', async () => {
        const reqBody = getFixture('client.registerPayload');
        const res = await fetch('/clients/signUp', {
          method: 'post',
          body: JSON.stringify(reqBody),
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Object.keys(resBody)).toMatchSnapshot();
        expect(
          omit(
            resBody,
            '_id',
            '_sid',
            'createdAt',
            'updatedAt',
            'groups',
            'password',
            'verificationCode',
            'verificationCodeDate'
          )
        ).toMatchSnapshot();
      });
    });
    // // Then attempt a login from device
    // describe('POST /login/device', () => {
    //   it('should return 401 as user is pristine', async () => {
    //     const {udid: device} = getFixture('device.olouvignes');
    //     const {phoneNumber} = getFixture('user.olouvignes');
    //     const reqBody = {username: phoneNumber, device};
    //     const res = await fetch('/login/device', {
    //       method: 'post',
    //       body: JSON.stringify(reqBody),
    //       headers: {'Content-Type': 'application/json'}
    //     })
    //       .expect(401)
    //       .expect('content-type', /^application\/json/);
    //     const resBody = await res.json();
    //     expect(Object.keys(resBody)).toMatchSnapshot();
    //     expect(resBody).toMatchSnapshot();
    //   });
    // });
    // // Verify the newly created user and login
    // describe('POST /workers/confirmSignUp', () => {
    //   it('should return 200 when `reqBody` is valid', async () => {
    //     const {phoneNumber} = getFixture('user.olouvignes');
    //     const {udid: device} = getFixture('device.olouvignes');
    //     const {verificationCode} = await mongo
    //       .model('User')
    //       .findOne({username: phoneNumber}, {projection: {verificationCode: 1}});
    //     const reqBody = {username: phoneNumber, device, verificationCode};
    //     const res = await fetch('/workers/confirmSignUp', {
    //       method: 'post',
    //       body: JSON.stringify(reqBody),
    //       headers: {'Content-Type': 'application/json'}
    //     })
    //       .expect(200)
    //       .expect('content-type', /^application\/json/);
    //     const resBody = await res.json();
    //     expect(Object.keys(resBody)).toMatchSnapshot();
    //     expect(omit(resBody.user, '_id', '_sid')).toMatchSnapshot();
    //   });
    // });
    // // Confirm that future login are now working properly
    // describe('POST /login/device (bis)', () => {
    //   it('should return 200 once user is verfied', async () => {
    //     const {udid: device} = getFixture('device.olouvignes');
    //     const {phoneNumber} = getFixture('user.olouvignes');
    //     const reqBody = {username: phoneNumber, device};
    //     const res = await fetch('/login/device', {
    //       method: 'post',
    //       body: JSON.stringify(reqBody),
    //       headers: {'Content-Type': 'application/json'}
    //     })
    //       .expect(200)
    //       .expect('content-type', /^application\/json/);
    //     const resBody = await res.json();
    //     expect(Object.keys(resBody)).toMatchSnapshot();
    //     expect(omit(resBody.user, '_id', '_sid')).toMatchSnapshot();
    //   });
    // });
    //   describe('POST /workers/confirmSignUp', () => {
    //     it('should return 200 when both `username` and `verificationCode` are valid', async () => {
    //       const {username} = await insertFixture('User', {username: '+33600000001', verificationCode: '1234'});
    //       const reqBody = {username, verificationCode: '1234'};
    //       const res = await fetch('/workers/confirmSignUp', {
    //         method: 'post',
    //         body: JSON.stringify(reqBody),
    //         headers: {'Content-Type': 'application/json'}
    //       })
    //         .expect(200)
    //         .expect('content-type', /^application\/json/);
    //       const resBody = await res.json();
    //       expect(Object.keys(resBody)).toMatchObject(['ok', 'n', 'nModified']);
    //       expect(resBody.ok).toEqual(1);
    //       expect(resBody.n).toEqual(1);
    //       expect(resBody.nModified).toEqual(1);
    //     });
    //     it('should return 404 when `username` is invalid', async () => {
    //       const reqBody = {username: 'anonymous', verificationCode: '0000'};
    //       await fetch('/workers/confirmSignUp', {
    //         method: 'post',
    //         body: JSON.stringify(reqBody),
    //         headers: {'Content-Type': 'application/json'}
    //       }).expect(404);
    //     });
    //     it('should return 403 when `verificationCode` is invalid', async () => {
    //       const {username} = await insertFixture('User', {username: '+33600000002', verificationCode: '1234'});
    //       const reqBody = {username, verificationCode: '0000'};
    //       await fetch('/workers/confirmSignUp', {
    //         method: 'post',
    //         body: JSON.stringify(reqBody),
    //         headers: {'Content-Type': 'application/json'}
    //       }).expect(403);
    //     });
    //   });
  });
});
