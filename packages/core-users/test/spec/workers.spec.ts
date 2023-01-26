import {ObjectId} from '@mongozest/core';
import {makeFetch} from 'supertest-fetch';
import tmp from 'tmp';
import router from './../../src/routers/workers';
import {createTestApp, getDbName, models, omitDynamicFields} from './../utils';

const DB_NAME = getDbName(__filename);
const app = createTestApp({routers: [router]});
const {mongo, redis, insertFixture, getFixture} = app.locals;
const fetch = makeFetch(app);

// jest.mock('@slack/webhook');

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels(models);
});

afterAll(async () => {
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('registration', () => {
  let userId: ObjectId;

  beforeAll(async () => {
    await mongo.model('User').deleteMany({});
    await mongo.model('Worker').deleteMany({});
    const {_id: insertedUserId} = await insertFixture('user.workerBeforeOnboarding');
    userId = insertedUserId;
  });

  describe('Identity PATCH /workers/me/user', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationIdentityPayload');
      const res = await fetch(`/workers/me/user?$user=${userId}`, {
        method: 'patch',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Avatar: PATCH /workers/me/user', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationAvatarPayload');
      const res = await fetch(`/workers/me/user?$user=${userId}`, {
        method: 'patch',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(404) // @TODO Need to mock file activation
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Personal: POST /workers/createProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationPersonalPayload');
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Licenses: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationLicensesPayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Home Place: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationHomePlacePayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Available Regions: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationAvailableRegionsPayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Available Slots: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationAvailableSlotsPayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Terms of Use: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.registrationAcceptTermsPayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });

  // End of onboarding
  describe('Home Screen: GET /workers/me', () => {
    it('should return 200', async () => {
      const res = await fetch(
        `/workers/me?projection=%7B%22experiences%22:1,%22certificates%22:1,%22languages%22:1,%22legalEntity%22:1,%22legalIdentity%22:1,%22bankAccount%22:1,%22user%22:1,%22hasAcceptedTermsAt%22:1%7D&population=%7B%22user%22:1%7D&$user=${userId}`,
        {
          method: 'get',
          headers: {'Content-Type': 'application/json'}
        }
      )
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody, 'user._sid')).toMatchSnapshot();
    });
    // Start of in-app onboarding

    describe('Experiences: PATCH /workers/me', () => {
      it('should return 200', async () => {
        const reqBody = getFixture('worker.addExperiencePayload');
        const res = await fetch(`/workers/me?$user=${userId}`, {
          method: 'patch',
          body: JSON.stringify(reqBody),
          headers: {'Content-Type': 'application/json'}
        })
          .expect(200)
          .expect('content-type', /^application\/json/);
        const resBody = await res.json();
        expect(Object.keys(resBody)).toMatchSnapshot();
        expect(omitDynamicFields(resBody)).toMatchSnapshot();
      });
    });
  });
  describe('Certificates: PATCH /workers/me', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.addCertificatePayload');
      const res = await fetch(`/workers/me?$user=${userId}`, {
        method: 'patch',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Languages: PATCH /workers/me', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.addLanguagePayload');
      const res = await fetch(`/workers/me?$user=${userId}`, {
        method: 'patch',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
  describe('Legal Entity: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.addLegalEntityPayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody, 'legalEntity.numberDate')).toMatchSnapshot();
    });
  });
  describe('Identity Document: POST /workers/updateProfile', () => {
    it('should return 200', async () => {
      const reqBody = getFixture('worker.addIdentityDocumentPayload');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(404) // @TODO Need to mock file activation
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      expect(omitDynamicFields(resBody)).toMatchSnapshot();
    });
  });
});

describe('/workers', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });

  describe('POST /workers', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const reqBody = getFixture('worker.olouvignes', {user: userId});
      const res = await fetch(`/workers?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });

  describe('POST /workers/createProfile', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const reqBody = getFixture('worker.registrationPersonalPayload');
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    it('should return 200 with a profile picture', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const tmpFileName = tmp.fileSync({tmpdir: '/tmp'}).name;
      const {uri, createdAt} = await insertFixture('File', {
        owner: userId,
        uri: `protected/${userId}/.tmp/workers/384a42652609635222c7c30321ae2528/picture.jpg`,
        path: tmpFileName.replace(/^\/tmp/, '')
      });
      const reqBody = {
        ...getFixture('worker.registrationPersonalPayload'),
        avatar: `${uri}?t=${createdAt.getTime()}`
      };
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      // expect(resBody.avatar).toEqual(
      //   `protected/${userId}/workers/${resBody._sid}/picture.jpg?t=${new Date(createdAt).getTime()}`
      // );
    });

    it('should return 422 when `user` is valid but payload is invalid', async () => {
      const {_id: userId} = await insertFixture('User');
      const reqBody = {gender: 'male'};
      const res = await fetch(`/workers/createProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      }).expect(422);
    });
  });

  describe('POST /workers/updateProfile', () => {
    it('should return 200 when both `user` and payload are valid', async () => {
      const {_id: userId} = await insertFixture('user.worker');
      const {_id: workerId} = await insertFixture('worker.olouvignes', {user: userId});
      const reqBody = getFixture('worker.updateProfile');
      const res = await fetch(`/workers/updateProfile?$user=${userId}`, {
        method: 'post',
        body: JSON.stringify(reqBody),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });

  describe('DELETE /workers/:_sid', () => {
    it('should return 200', async () => {
      const {_id: adminUserId} = await insertFixture('User.admin');
      const {_id: userId} = await insertFixture('user.worker');
      const {_id: workerId, _sid: workerSid} = await insertFixture('worker.olouvignes', {user: userId});
      const {_id: positionId} = await insertFixture('Position');
      const {_id: organizationId} = await insertFixture('Organization.magenta');
      const {_id: missionId} = await insertFixture('Mission', {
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
      const res = await fetch(`/workers/${workerSid}?$user=${adminUserId}`, {
        method: 'delete',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
      const worker = await mongo.model('Worker').findById(workerId);
      expect(worker).toEqual(null);
      const applications = await mongo.model('Application').find({worker: workerId});
      expect(applications).toEqual([]);
    });
  });
});
