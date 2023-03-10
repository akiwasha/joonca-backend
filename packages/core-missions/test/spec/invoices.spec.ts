import {makeFetch} from 'supertest-fetch';
import router from './../../src/routers/invoices';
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

describe('/enrollments', () => {
  beforeEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Worker').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({}),
      mongo.model('Application').deleteMany({}),
      mongo.model('Enrollment').deleteMany({}),
      mongo.model('Timesheet').deleteMany({}),
      mongo.model('Invoice').deleteMany({}),
      mongo.model('OrderForm').deleteMany({})
    ]);
  });

  describe('POST /invoices', () => {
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
      const {_id: timesheetId} = await insertFixture('Timesheet.ivalis', {
        enrollment: enrollmentId,
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId,
        orderForm: orderFormId
      });
      const body = await getFixture('Invoice', {
        enrollment: enrollmentId,
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId,
        timesheet: timesheetId,
        orderForm: orderFormId
      });
      const res = await fetch(`/invoices?$user=${userId}`, {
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
