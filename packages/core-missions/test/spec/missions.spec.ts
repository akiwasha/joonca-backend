import {map, pick} from 'lodash';
import {makeFetch} from 'supertest-fetch';
import router from './../../src/routers/missions';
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

describe('/missions', () => {
  afterEach(async () => {
    await Promise.all([
      mongo.model('User').deleteMany({}),
      mongo.model('Position').deleteMany({}),
      mongo.model('Organization').deleteMany({})
    ]);
  });

  describe('POST /missions', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User');
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const body = {...getFixture('mission'), organization: organizationId, position: positionId};
      const res = await fetch(`/missions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      const {dayCount, hourCount, ..._rest} = resBody;
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect({dayCount, hourCount}).toMatchSnapshot();
    });

    it('should properly handle a J+1 mission', async () => {
      const {_id: userId} = await insertFixture('User');
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const body = {...getFixture('mission.missionEndingNextDay'), organization: organizationId, position: positionId};
      const res = await fetch(`/missions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      const {dayCount, hourCount, ..._rest} = resBody;
      expect({dayCount, hourCount}).toMatchSnapshot();
    });

    it('should return 422 when `organization` is missing', async () => {
      const {_id: userId} = await insertFixture('User');
      const {_id: positionId} = await insertFixture('Position');
      const body = {...getFixture('mission'), position: positionId};
      const res = await fetch(`/missions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });

  describe('PATCH /missions/:_sid', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_sid: missionSid} = await insertFixture('Mission', {position: positionId, organization: organizationId});
      const body = {headCount: 10};
      const res = await fetch(`/missions/${missionSid}?$user=${userId}`, {
        method: 'patch',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
    // it('should return 400 when payload is invalid', async () => {
    //   const {_id: userId} = await insertFixture('User.worker');
    //   const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
    //   const {_id: positionId} = await insertFixture('Position');
    //   const {_id: organizationId} = await insertFixture('Organization.magenta');
    //   const {_sid: missionSid} = await insertFixture('Mission', {position: positionId, organization: organizationId});
    //   const body = {status: 'published'};
    //   const res = await fetch(`/missions/${missionSid}?$user=${userId}`, {
    //     method: 'patch',
    //     body: JSON.stringify(body),
    //     headers: {'Content-Type': 'application/json'}
    //   })
    //     .expect(200)
    //     .expect('content-type', /^application\/json/);
    //   const resBody = await res.json();
    //   expect(Object.keys(resBody)).toMatchSnapshot();
    // });
  });

  describe('POST /worker/missions/:_sid/apply', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_sid: missionSid} = await insertFixture('Mission', {position: positionId, organization: organizationId});
      const body = {};
      const res = await fetch(`/worker/missions/${missionSid}/apply?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
    it('should return 400 if enrollmentDeadline is in the past', async () => {
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        enrollmentDeadlineHours: 1e5
      });
      const body = {};
      const res = await fetch(`/worker/missions/${missionSid}/apply?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(400)
        .expect('content-type', /^application\/json/);
    });
  });

  describe('POST /missions/:_sid/terminate', () => {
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
      const body = {};
      const res = await fetch(`/missions/${missionSid}/terminate?$user=${adminUserId}`, {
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

  describe('POST /missions/:_sid/publish', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        status: 'draft'
      });
      const {_id: applicationId} = await insertFixture('Application', {
        worker: workerId,
        user: userId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/publish?$user=${adminUserId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
    it('should return 400 when startsAt ends up in the past', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        dateSlots: [
          {
            startDate: '2018-11-08T00:00:00.000Z',
            endDate: '2018-11-14T00:00:00.000Z',
            weekDays: [1, 2, 3, 4, 5, 6, 0],
            startTime: '1970-01-01T10:00:00.000Z',
            endTime: '1970-01-01T18:00:00.000Z'
          }
        ],
        status: 'draft'
      });
      const {_id: applicationId} = await insertFixture('Application', {
        worker: workerId,
        user: userId,
        mission: missionId,
        position: positionId,
        organization: organizationId
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/publish?$user=${adminUserId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(400)
        .expect('content-type', /^application\/json/);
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
      const mission = await mongo.model('Mission').findById(missionId);
      expect(pick(mission, 'status', 'isPublished', 'isClosed', 'isScheduled')).toMatchSnapshot();
      expect(map(mission.statusHistory, 'status')).toMatchSnapshot();
    });
  });

  describe('POST /missions/:_sid/schedule', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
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
        organization: organizationId,
        clientStatus: 'accepted'
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/schedule?$user=${adminUserId}`, {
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

  describe('POST /missions/:_sid/end', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        status: 'scheduled',
        isDraft: false
      });
      const {_id: applicationId} = await insertFixture('Application', {
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId
      });
      await insertFixture('Enrollment.confirmed', {
        application: applicationId,
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}/end?$user=${adminUserId}`, {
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

  describe('POST /missions/:_sid/reschedule', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {
        _id: missionId,
        _sid: missionSid,
        dateSlots,
        enrollmentDeadlineHours,
        meetingTimeMinutes
      } = await insertFixture('Mission', {
        position: positionId,
        organization: organizationId,
        status: 'scheduled',
        isDraft: false
      });
      const {_id: applicationId} = await insertFixture('Application', {
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId,
        status: 'confirmed'
      });
      await insertFixture('Enrollment.confirmed', {
        application: applicationId,
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId,
        providerId: 'a0R1l000001QMaUEAY'
      });
      const updatedDateSlots = [{...dateSlots[0], endTime: '1970-01-01T19:00:00.000Z'}];
      const body = {dateSlots: updatedDateSlots, enrollmentDeadlineHours, meetingTimeMinutes};
      const res = await fetch(`/missions/${missionSid}/reschedule?$user=${adminUserId}`, {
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

  describe('onHeadCountChange', () => {
    it('should properly dequeue pending applications', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('User.worker');
      const {_id: workerId} = await insertFixture('Worker.olouvignes', {user: userId});
      const {_id: userIdB} = await insertFixture('User.worker', {username: 'foo@barB.com'});
      const {_id: workerIdB} = await insertFixture('Worker.olouvignes', {user: userIdB});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId, _sid: missionSid} = await insertFixture('Mission', {
        headCount: 1,
        position: positionId,
        organization: organizationId,
        status: 'scheduled',
        isDraft: false
      });
      await insertFixture('Application', {
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userId,
        worker: workerId,
        status: 'confirmed',
        statusDate: new Date(),
        workerStatus: 'confirmed',
        workerStatusDate: new Date()
      });
      await insertFixture('Application', {
        mission: missionId,
        organization: organizationId,
        position: positionId,
        user: userIdB,
        worker: workerIdB,
        status: 'queued',
        statusDate: new Date(),
        clientStatus: 'queued',
        clientStatusDate: new Date()
      });
      const res = await fetch(`/missions/${missionSid}?$user=${adminUserId}`, {
        method: 'patch',
        body: JSON.stringify({headCount: 2}),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const applications = await mongo.model('Application').find({mission: missionId, status: 'queued'});
      expect(applications).toEqual([]);
    });
  });

  describe('DELETE /missions/:_sid', () => {
    it('should return 200 when payload is valid', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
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
        organization: organizationId,
        clientStatus: 'accepted'
      });
      const body = {};
      const res = await fetch(`/missions/${missionSid}?$user=${adminUserId}`, {
        method: 'delete',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const mission = await mongo.model('Mission').findById(missionId);
      expect(mission).toEqual(null);
      const applications = await mongo.model('Application').find({mission: missionId});
      expect(applications).toEqual([]);
    });
  });

  describe('/client/missions', () => {
    describe('POST /client/missions', () => {
      it('should support a mission without multiple dates', async () => {
        const {_id: userId} = await insertFixture('User.client');
        const {_id: organizationId} = await insertFixture('Organization.magenta');
        const {_id: clientId} = await insertFixture('Client.someClient', {user: userId, organization: organizationId});
        const {_id: positionId} = await insertFixture('Position');
        const body = {...getFixture('Client.createMissionPayload')};
        const res = await fetch(`/client/missions?$user=${userId}`, {
          method: 'post',
          body: JSON.stringify(body),
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        const {
          _id,
          _sid,
          createdAt,
          createdBy,
          updatedAt,
          updatedBy,
          organization,
          position,
          providerId,
          statusDate,
          statusHistory,
          ...otherProps
        } = resBody;
        expect(Object.keys(resBody).sort()).toMatchSnapshot();
        expect(otherProps).toMatchSnapshot();
      });
    });
    it('should support a mission with multiple dates', async () => {
      const {_id: userId} = await insertFixture('User.client');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: clientId} = await insertFixture('Client.someClient', {user: userId, organization: organizationId});
      const {_id: positionId} = await insertFixture('Position');
      const body = {...getFixture('Client.createMissionWithMultipleDatesPayload')};
      const res = await fetch(`/client/missions?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(body),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      const {
        _id,
        _sid,
        createdAt,
        createdBy,
        updatedAt,
        updatedBy,
        organization,
        position,
        providerId,
        statusDate,
        statusHistory,
        ...otherProps
      } = resBody;
      expect(Object.keys(resBody).sort()).toMatchSnapshot();
      expect(otherProps).toMatchSnapshot();
    });
  });
});
