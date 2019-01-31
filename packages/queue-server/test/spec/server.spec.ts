import {makeFetch} from 'supertest-fetch';
import {getDbName} from './../utils';

import app, {stopQueues} from './../../src';

const DB_NAME = getDbName(__filename);
const {mongo, redis} = app.locals;
const fetch = makeFetch(app);

beforeAll(async () => {
  await app.locals.start({dbName: DB_NAME, dropDatabase: true});
});

afterAll(async () => {
  await stopQueues();
  await Promise.all([redis.quit(), mongo.disconnect()]);
});

describe('queue-server', () => {
  describe('GET /', () => {
    it('should return 200 with a valid json', async () => {
      const res = await fetch('/', {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });
  describe('GET /healthz', () => {
    it('should return 200 with a valid json', async () => {
      const res = await fetch('/healthz', {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });
  describe('GET /version', () => {
    it('should return 200 with a valid json', async () => {
      const res = await fetch('/version', {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(200)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });
  describe('GET /robots.txt', () => {
    it('should return 200 with a valid robots.txt', async () => {
      const res = await fetch('/robots.txt', {
        method: 'get'
      })
        .expect(200)
        .expect('content-type', /^text\/plain/);
      const resBody = await res.text();
      expect(resBody).toMatchSnapshot();
    });
  });
  describe('GET /favicon.ico', () => {
    it('should return 200 with a valid favicon.ico', async () => {
      const res = await fetch('/favicon.ico', {
        method: 'get'
      })
        .expect(200)
        .expect('content-type', /^image\/x-icon/);
    });
  });
  describe('GET /404', () => {
    it('should return 404 with a valid json', async () => {
      const res = await fetch('/404', {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(404)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });
  describe('GET /500', () => {
    it('should return 200 with a valid json', async () => {
      const res = await fetch('/500', {
        method: 'get',
        headers: {'Content-Type': 'application/json'}
      })
        .expect(500)
        .expect('content-type', /^application\/json/);
      const resBody = await res.json();
      expect(Object.keys(resBody)).toMatchSnapshot();
    });
  });
});
