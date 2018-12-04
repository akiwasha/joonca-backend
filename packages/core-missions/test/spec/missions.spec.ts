import {makeFetch} from 'supertest-fetch';
import {ObjectId} from '@mgcrea/mongozest';

import models from './../../src/models';
import {models as userModels} from '@joonca/core-users';
import router from './../../src/routers/missions';
import {createTestApp} from './../utils/app';

const DB_NAME = getDbName(__filename);

const app = createTestApp({routers: [router]});
const {mongo, insertFixture} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  const db = await mongo.connect(DB_NAME).catch(() => process.exit(1));
  await db.dropDatabase();
  await mongo.loadModels({...models, ...userModels});
});

afterAll(async () => {
  await mongo.disconnect();
});

const fixture = {
  category: 'N11',
  headCount: 2,
  designation: '11682',
  experienceLevel: 'B1',
  educationDegree: 'BTS',
  languages: {fr: 'B1'},
  salary: 9.9,
  salaryType: 'hourly',
  dateSlots: [
    {
      startDate: '2018-11-08T00:00:00.000Z',
      endDate: '2018-11-14T00:00:00.000Z',
      weekDays: [1, 2, 3, 4, 5, 6, 0],
      startTime: '1970-01-01T10:00:00.000Z',
      endTime: '1970-01-01T18:00:00.000Z'
    }
  ],
  place: {
    name: '15 Rue Diderot, 93170 Bagnolet, France',
    streetNumber: '15',
    route: 'Rue Diderot',
    postalCode: '93170',
    locality: 'Bagnolet',
    country: 'France',
    location: {type: 'Point', coordinates: [2.416557, 48.874273]}
  },
  title: 'Mission',
  description:
    "Avec l'appui d'une équipe opérationnelle et sous la supervision de la D.A.F., vous aurez en charge les missions opérationnelles suivantes",
  contactNumber: '+33605222333'
};

const foo = {
  category: 'N11',
  headCount: 2,
  designation: '11682',
  experienceLevel: 'A1',
  educationDegree: 'none',
  languages: {fr: 'B1'},
  salary: 9.88,
  salaryType: 'hourly',
  dateSlots: [
    {
      startDate: '2018-11-08T00:00:00.000Z',
      endDate: '2018-11-14T00:00:00.000Z',
      weekDays: [1, 2, 3, 4, 5, 6, 0],
      startTime: '1970-01-01T10:00:00.000Z',
      endTime: '1970-01-01T18:00:00.000Z'
    }
  ],
  place: {
    name: '15 Rue De Marot, 81300 Lasgraisses, France',
    streetNumber: '15',
    route: 'Rue De Marot',
    postalCode: '81300',
    locality: 'Lasgraisses',
    country: 'France',
    location: {type: 'Point', coordinates: [2.033633, 43.819177], interpolated: true}
  },
  title: 'Mission ',
  description:
    "Avec l'appui d'une équipe opérationnelle et sous la supervision de la D.A.F., vous aurez en charge les missions opérationnelles suivantes",
  contactNumber: '+33605222333'
};

describe('/missions', () => {
  afterEach(async () => {
    await mongo.model('User').deleteMany({});
  });

  describe('POST /missions', () => {
    it('should return 200 when payload is valid', async () => {
      const {insertedId} = await insertFixture('User');
      const res = await fetch('/missions', {
        method: 'post',
        body: JSON.stringify(fixture),
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });

    // it('should return 401 when `user` is missing', async () => {
    //   const reqBody = {firstName: 'Olivier', lastName: 'Louvignes'};
    //   const res = await fetch(`/missions/createProfile`, {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(401);
    // });

    // it('should return 403 when `user` is invalid', async () => {
    //   const invalidId = new ObjectId();
    //   const reqBody = {user: invalidId, firstName: 'Olivier', lastName: 'Louvignes'};
    //   const res = await fetch(`/missions/createProfile?$user=${invalidId}`, {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(403);
    // });

    // it.only('should return 422 when `user` is valid but payload is invalid', async () => {
    //   const {insertedId} = await insertFixture('User');
    //   const reqBody = {firstName: 'Olivier'};
    //   const res = await fetch(`/missions/createProfile?$user=${insertedId}`, {
    //     method: 'post',
    //     body: JSON.stringify(reqBody),
    //     headers: {'Content-Type': 'application/json'}
    //   }).expect(422);
    // });
  });
});
