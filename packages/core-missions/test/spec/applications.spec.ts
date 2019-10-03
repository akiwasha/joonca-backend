import {makeFetch} from 'supertest-fetch';
import {isPlainObject, map, pick} from 'lodash';
import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';

import models from './../../src/models';
import missionsRouter from './../../src/routers/missions';
import router from './../../src/routers/applications';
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

describe('/applications', () => {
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
    describe('GET /worker/applications', () => {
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
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId
        });
        const body = {};
        const res = await fetch(`/worker/applications?$user=${userId}`, {
          method: 'get',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Array.isArray(resBody)).toBeTruthy();
        expect(resBody.length).toEqual(1);
        // expect(omit(resBody[0], '_id', 'mission', 'position', 'organization')).toMatchSnapshot();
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
        const {_sid: applicationSid} = await insertFixture('Application', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId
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
        const application = await mongo.model('Application').findBySid(applicationSid);
        expect(pick(application, 'latestStatus', 'isClosed')).toMatchSnapshot();
        expect(map(application.statusHistory, 'status')).toMatchSnapshot();
      });
    });

    describe('POST /worker/applications/:_sid/cancel', () => {
      it('should return 200 when payload is valid', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_sid: applicationSid} = await insertFixture('Application', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId
        });
        const res = await fetch(`/worker/applications/${applicationSid}/cancel?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(isPlainObject(resBody)).toBeTruthy();
        expect(resBody).toMatchSnapshot();
        // Check database application
        const application = await mongo.model('Application').findOne({_sid: applicationSid});
        const {workerStatus, statusHistory} = application;
        expect(workerStatus).toEqual('withdrawn');
        expect(statusHistory[statusHistory.length - 1].status).toEqual('withdrawn');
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
        const {_sid: applicationSid} = await insertFixture('Application.withdrawn', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId
        });
        await fetch(`/worker/applications/${applicationSid}/cancel?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(412)
          .expect('content-type', /^application\/json/);
      });
    });

    describe('POST /worker/applications/:_sid/confirm', () => {
      it.only('should return 200 when payload is valid', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_sid: applicationSid} = await insertFixture('Application', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId,
          clientStatus: 'scheduled'
        });
        const res = await fetch(`/worker/applications/${applicationSid}/confirm?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(isPlainObject(resBody)).toBeTruthy();
        expect(resBody).toMatchSnapshot();
        // Check database application
        const application = await mongo.model('Application').findOne({_sid: applicationSid});
        const {workerStatus, statusHistory} = application;
        expect(workerStatus).toEqual('confirmed');
        expect(statusHistory[statusHistory.length - 1].status).toEqual('confirmed');
      });
      it('should return 412 if there is a conflicting enrollment', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');

        const {_id: existingMissionId, _sid: existingMissionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_id: existingApplicationId} = await insertFixture('Application', {
          worker: workerId,
          user: userId,
          mission: existingMissionId,
          position: positionId,
          organization: organizationId
        });
        await insertFixture('Enrollment.confirmed', {
          application: existingApplicationId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: applicationSid} = await insertFixture('Application', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId,
          clientStatus: 'scheduled'
        });
        const res = await fetch(`/worker/applications/${applicationSid}/confirm?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(412)
          .expect('content-type', /^application\/json/);
      });
      it('should return 412 if already confirmed', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId
        });
        const {_sid: applicationSid} = await insertFixture('Application.confirmed', {
          worker: workerId,
          user: userId,
          mission: missionId,
          position: positionId,
          organization: organizationId
        });
        await fetch(`/worker/applications/${applicationSid}/confirm?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(412)
          .expect('content-type', /^application\/json/);
      });
    });
  });

  describe('POST /missions/:mission/applications/:_sid/accept', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const {_id: workerUserId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: workerUserId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_sid: applicationSid} = await insertFixture('Application', {
        worker: workerId,
        user: workerUserId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/applications/${applicationSid}/accept?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(isPlainObject(resBody)).toBeTruthy();
      expect(resBody).toMatchSnapshot();
      // Check database application
      const application = await mongo.model('Application').findOne({_sid: applicationSid});
      const {clientStatus, statusHistory} = application;
      expect(clientStatus).toEqual('accepted');
      expect(statusHistory[statusHistory.length - 1].status).toEqual('accepted');
    });
    it('should return 412 if already accepted', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const {_id: workerUserId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: workerUserId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_sid: applicationSid} = await insertFixture('Application.accepted', {
        worker: workerId,
        user: workerUserId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      await fetch(`/missions/${missionSid}/applications/${applicationSid}/accept?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(412)
        .expect('content-type', /^application\/json/);
    });
    it('should set status to "queued" when the mission is full', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const {_id: workerUserId} = await insertFixture('User.worker');
      const {_id: altWorkerUserId} = await insertFixture('User.worker', {username: 'foo@bar.com'});
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: workerUserId});
      const {_id: altWorkerId} = await insertFixture('Worker.olouvignes', {user: altWorkerUserId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        headCount: 1
      });
      await insertFixture('Application', {
        worker: altWorkerId,
        user: altWorkerUserId,
        mission: missionId,
        position: positionId,
        organization: organizationId,
        clientStatus: 'accepted',
        status: 'accepted'
      });
      const {_sid: applicationSid} = await insertFixture('Application', {
        worker: workerId,
        user: workerUserId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/applications/${applicationSid}/accept?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(isPlainObject(resBody)).toBeTruthy();
      expect(resBody).toMatchSnapshot();
      // Check database application
      const application = await mongo.model('Application').findOne({_sid: applicationSid});
      const {clientStatus, statusHistory} = application;
      expect(clientStatus).toEqual('queued');
      expect(statusHistory[statusHistory.length - 1].status).toEqual('queued');
    });
  });

  describe('POST /missions/:mission/applications/:_sid/reject', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const {_id: workerUserId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: workerUserId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_sid: applicationSid} = await insertFixture('Application', {
        worker: workerId,
        user: workerUserId,
        mission: missionId,
        position: positionId,
        organization: organizationId,
        workerStatus: 'applying'
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/applications/${applicationSid}/reject?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(isPlainObject(resBody)).toBeTruthy();
      expect(resBody).toMatchSnapshot();
    });
    it('should return 412 if already rejected', async () => {
      const {_id: userId} = await insertFixture('User.admin');
      const {_id: workerUserId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: workerUserId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId
      });
      const {_sid: applicationSid} = await insertFixture('Application.rejected', {
        worker: workerId,
        user: workerUserId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      await fetch(`/missions/${missionSid}/applications/${applicationSid}/reject?$user=${userId}`, {
        method: 'post',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(412)
        .expect('content-type', /^application\/json/);
    });
  });
});
