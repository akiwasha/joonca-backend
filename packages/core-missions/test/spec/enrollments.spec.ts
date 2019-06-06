import {makeFetch} from 'supertest-fetch';
import {isPlainObject, pick, map} from 'lodash';
import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';

import models from './../../src/models';
import missionsRouter from './../../src/routers/missions';
import router from './../../src/routers/enrollments';
import {createTestApp, getDbName} from './../utils';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [missionsRouter, router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...authModels, ...userModels});
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/enrollments', () => {
  beforeEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Worker').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({}),
      mongo.model('Application').deleteMany({}),
      mongo.model('Enrollment').deleteMany({})
    ]);
  });

  describe('/worker', () => {
    describe('GET /worker/enrollments', () => {
      it('should return 200 when payload is valid', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_id: applicationId} = await insertFixture('Application', {
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_id: enrollmentId} = await insertFixture('Enrollment.confirmed', {
          application: applicationId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const body = {};
        const res = await fetch(`/worker/enrollments?$user=${userId}`, {
          method: 'get',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Array.isArray(resBody)).toBeTruthy();
        expect(resBody.length).toEqual(1);
        expect(resBody[0]._id).toEqual(enrollmentId.toString());
      });
    });

    describe('POST /missions/:_sid/cancel', () => {
      it('should return 200 when payload is valid', async () => {
        const {_id: adminUserId} = await insertFixture('User.admin');
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId,
          status: 'published',
          isDraft: false
        });
        const {_id: applicationId} = await insertFixture('Application', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId
        });
        const {_sid: enrollmentSid} = await insertFixture('Enrollment.confirmed', {
          application: applicationId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const body = {};
        const res = await fetch(`/missions/${missionSid}/cancel?$user=${adminUserId}`, {
          method: 'post',
          body: JSON.stringify(body),
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Object.keys(resBody)).toMatchSnapshot();
        const enrollment = await mongo.model('Enrollment').findBySid(enrollmentSid);
        expect(pick(enrollment, 'status', 'isClosed')).toMatchSnapshot();
        expect(map(enrollment.statusHistory, 'status')).toMatchSnapshot();
      });
    });

    describe('POST /worker/enrollments/:_sid/abort', () => {
      it('should return 200 when payload is valid', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_id: applicationId} = await insertFixture('Application', {
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          createdBy: userId
        });
        const {_sid: enrollmentSid} = await insertFixture('Enrollment.confirmed', {
          application: applicationId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const res = await fetch(`/worker/enrollments/${enrollmentSid}/abort?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(isPlainObject(resBody)).toBeTruthy();
        expect(resBody).toMatchSnapshot();
        // Check database application
        const enrollment = await mongo.model('Enrollment').findOne({_sid: enrollmentSid});
        const {status, statusHistory} = enrollment;
        expect(status).toEqual('aborted');
        expect(statusHistory[statusHistory.length - 1].status).toEqual('aborted');
      });
      it('should return 412 if already aborted', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_id: applicationId} = await insertFixture('Application', {
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: enrollmentSid} = await insertFixture('Enrollment.aborted', {
          application: applicationId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          createdBy: userId
        });
        await fetch(`/worker/enrollments/${enrollmentSid}/abort?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(400)
          .expect('content-type', /^application\/json/);
      });
    });
  });
});
