import {isPlainObject} from 'lodash';
import {makeFetch} from 'supertest-fetch';
import router from './../../src/routers/timesheets';
import {createTestApp, getDbName, models} from './../utils';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels(models);
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('/timesheets', () => {
  beforeEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Worker').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({}),
      mongo.model('Application').deleteMany({}),
      mongo.model('Enrollment').deleteMany({}),
      mongo.model('Timesheet').deleteMany({}),
      mongo.model('OrderForm').deleteMany({})
    ]);
  });

  describe('POST /timesheets', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        status: 'scheduled'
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
      const {_id: orderFormId} = await insertFixture('OrderForm', {
        enrollment: enrollmentId,
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId
      });
      const body = await getFixture('Timesheet.ivalis', {
        enrollment: enrollmentId,
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId,
        orderForm: orderFormId
      });
      const res = await fetch(`/timesheets?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });

  describe('/client', () => {
    describe('POST /client/timesheets', () => {
      it('should return 200 when payload is valid', async () => {
        const {_id: userId} = await insertFixture('User.worker');
        const {_id: clientUserId} = await insertFixture('User.client');
        const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
        const {_id: positionId} = await insertFixture('Position');
        const {_id: organizationId} = await insertFixture('Organization.magenta', {ownedBy: clientUserId});
        await insertFixture('Client.someClient', {user: clientUserId, organization: organizationId});
        const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
          position: positionId,
          organization: organizationId,
          status: 'scheduled'
        });
        const {_id: applicationId} = await insertFixture('Application', {
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: enrollmentSid} = await insertFixture('Enrollment.confirmed', {
          application: applicationId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: workerId
        });
        const body = await getFixture('Timesheet.clientForm', {
          enrollment: enrollmentSid
        });
        const res = await fetch(`/client/timesheets?$user=${clientUserId}`, {
          method: 'post',
          body: JSON.stringify(body),
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Object.keys(resBody)).toMatchSnapshot();
      });
    });
  });

  describe('/worker', () => {
    describe('GET /worker/timesheets', () => {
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
        const {_id: orderFormId} = await insertFixture('OrderForm', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_id: timesheetId} = await insertFixture('Timesheet.submitted', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: orderFormId
        });
        const res = await fetch(`/worker/timesheets?$user=${userId}`, {
          method: 'get',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Array.isArray(resBody)).toBeTruthy();
        expect(resBody.length).toEqual(1);
        expect(resBody[0]._id).toEqual(timesheetId.toString());
      });
    });

    describe('POST /worker/timesheets/:_sid/validate', () => {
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
        const {_id: orderFormId} = await insertFixture('OrderForm', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: timesheetSid} = await insertFixture('Timesheet.submitted', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: orderFormId
        });
        const res = await fetch(`/worker/timesheets/${timesheetSid}/validate?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(isPlainObject(resBody)).toBeTruthy();
        expect(resBody).toMatchSnapshot();
        // Check database application
        const enrollment = await mongo.model('Timesheet').findOne({_sid: timesheetSid});
        const {status, statusHistory} = enrollment;
        expect(status).toEqual('validated');
        expect(statusHistory[statusHistory.length - 1].status).toEqual('validated');
      });
      it('should return 412 if already validated', async () => {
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
        const {_id: orderFormId} = await insertFixture('OrderForm', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: timesheetSid} = await insertFixture('Timesheet.validated', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: orderFormId
        });
        await fetch(`/worker/timesheets/${timesheetSid}/validate?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'}
        })
          .expect(412)
          .expect('content-type', /^application\/json/);
      });
    });

    describe('POST /worker/timesheets/:_sid/correct', () => {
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
        const {_id: orderFormId} = await insertFixture('OrderForm', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: timesheetSid} = await insertFixture('Timesheet.submitted', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: orderFormId
        });
        const body = JSON.stringify({
          workPeriods: [
            {
              startDate: '2019-04-29T10:02:00.000Z',
              endDate: '2019-04-29T13:30:00.000Z'
            },
            {
              startDate: '2019-04-29T13:35:00.000Z',
              endDate: '2019-04-29T17:28:00.000Z'
            }
          ],
          comment: 'Some comment'
        });
        const res = await fetch(`/worker/timesheets/${timesheetSid}/correct?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'},
          body
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(isPlainObject(resBody)).toBeTruthy();
        expect(resBody).toMatchSnapshot();
        // Check database application
        const enrollment = await mongo.model('Timesheet').findOne({_sid: timesheetSid});
        const {status, statusHistory} = enrollment;
        expect(status).toEqual('corrected');
        expect(statusHistory[statusHistory.length - 1].status).toEqual('corrected');
      });
      it('should return 400 for noop', async () => {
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
        const {_id: orderFormId} = await insertFixture('OrderForm', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: timesheetSid} = await insertFixture('Timesheet.submitted', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: orderFormId
        });
        const body = JSON.stringify({
          workPeriods: [
            {
              startDate: '2019-04-29T10:02:00.000Z',
              endDate: '2019-04-29T13:30:00.000Z'
            },
            {
              startDate: '2019-04-29T13:35:00.000Z',
              endDate: '2019-04-29T17:27:00.000Z'
            }
          ],
          comment: 'Some comment'
        });
        const res = await fetch(`/worker/timesheets/${timesheetSid}/correct?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'},
          body
        })
          .expect(400)
          .expect('content-type', /^application\/json/);
      });
      it('should return 412 if already corrected', async () => {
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
        const {_id: orderFormId} = await insertFixture('OrderForm', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId
        });
        const {_sid: timesheetSid} = await insertFixture('Timesheet.corrected', {
          enrollment: enrollmentId,
          mission: missionId,
          organization: organizationId,
          position: positionId,
          user: userId,
          worker: workerId,
          orderForm: orderFormId
        });
        const body = JSON.stringify({
          workPeriods: [
            {
              startDate: '2019-04-29T10:02:00.000Z',
              endDate: '2019-04-29T13:30:00.000Z'
            },
            {
              startDate: '2019-04-29T13:35:00.000Z',
              endDate: '2019-04-29T17:27:00.000Z'
            }
          ],
          comment: 'Some comment'
        });
        const res = await fetch(`/worker/timesheets/${timesheetSid}/correct?$user=${userId}`, {
          method: 'post',
          headers: {'Content-Type': 'application/json'},
          body
        })
          .expect(412)
          .expect('content-type', /^application\/json/);
      });
    });
  });
});
