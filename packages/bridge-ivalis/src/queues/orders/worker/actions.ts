import {Job} from 'bull';
import assert from 'assert';
import {
  getOrder as getIvalisOrder,
  replyOrder as replyIvalisOrder,
  createPerson as createIvalisPerson,
  createEnrollment as createIvalisEnrollment
} from 'src/api/ivalis';
import {createMission} from 'src/api/joonca';
import {USER_AGENT, MINIMUM_SALARY} from 'src/config/env';
import {castIvalisOrderAsMission, castWorkerAsIvalisPerson} from 'src/utils/casting';
import {getMission, fetchMissionApplications} from 'src/api/joonca';
import log, {chalkString, chalkNumber, chalkStringArray} from '@joonca/utils-logger';
import {HTTPError} from 'got';

interface HTTPErrorWithBody extends HTTPError {
  body?: {[s: string]: any};
  statusCode?: number;
}

export const createMissionFromIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId} = data;
  const order = await getIvalisOrder(recordId);
  const {status} = order;
  job.progress(25);
  const mission = await castIvalisOrderAsMission(order);
  job.progress(50);
  let result;
  try {
    result = await createMission(mission);
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode} = err as HTTPErrorWithBody;
      // Order already exists
      if (statusCode === 409) {
        job.progress(100);
        return {ok: 1, n: 0};
      }
      return;
    }
    throw err;
  }
  const {_id, _sid} = result;
  if (status === 'pending') {
    job.progress(75);
    await replyIvalisOrder(recordId, true, {idExternal: _sid, reply: {comment: JSON.stringify({})}});
  }
  job.progress(100);
  return {ok: 1, n: 1, _id, _sid};
};

export const scheduleMissionFromIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing "missionSid" in job data');
  const mission = await getMission(missionSid, {
    population: {organization: 1, position: 1}
  });

  const {status, provider, providerId} = mission;
  assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched mission with sid=${missionSid}`);
  if (status !== 'scheduled') {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not scheduled anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0, n: 0}; // ok: 1?
  }

  const applications = await fetchMissionApplications(missionSid, {
    filter: {clientStatus: 'accepted'},
    population: {user: 1, worker: 1}
  });
  log.info(`Successfully fetch mission with _sid=${chalkString(missionSid)}`);
  job.progress(25);

  // Create every worker as an Ivalis person
  const workerIvalisIdMap = await applications.reduce(async (promiseSoFar: Promise<any>, application) => {
    const soFar = await promiseSoFar;
    const {_sid: applicationSid, clientStatus, user, worker} = application;
    const {_sid: workerSid} = worker;
    assert(
      clientStatus === 'accepted',
      `Invalid clientStatus="${clientStatus}" in fetched mission application with sid=${applicationSid}`
    );
    // @TODO drop-me when deep population is working
    worker.user = user;
    const ivalisPerson = castWorkerAsIvalisPerson(worker);
    try {
      const ivalisRes = await createIvalisPerson(ivalisPerson);
      soFar[workerSid] = ivalisRes.person.id;
      return soFar;
    } catch (err) {
      if (err instanceof HTTPError) {
        const {body = {}} = err as HTTPErrorWithBody;
        assert(body && body.error && body.error.code, 'Unexpected HTTPError body format');
        if (body.error.code === 'ERR-createPerson-0005') {
          // @TODO fetch back the person id
          soFar[workerSid] = '0031X000005hwwtQAA';
        }
        return soFar;
      }
      throw err;
    }
  }, Promise.resolve({}));
  // d({workerIvalisIdMap});
  const workersCount = Object.keys(workerIvalisIdMap).length;
  log.info(`Successfully synced ${chalkNumber(workersCount)}-worker(s) with Ivalis`);
  job.progress(50);

  // Then create an enrollment for everyPerson
  const workerIvalisEnrollmentMap = await Object.keys(workerIvalisIdMap).reduce(
    async (promiseSoFar: Promise<any>, workerSid) => {
      const soFar = await promiseSoFar;
      const personId = workerIvalisIdMap[workerSid];
      const enrollment = {
        personId,
        orderId: providerId,
        idExternal: workerSid,
        additionalPerson: false,
        hourlyRate: MINIMUM_SALARY, // @TODO
        comment: JSON.stringify({missionSid})
      };
      try {
        const ivalisRes = await createIvalisEnrollment(enrollment);
        soFar[workerSid] = ivalisRes.enrollment.id;
        return soFar;
      } catch (err) {
        if (err instanceof HTTPError) {
          const {body = {}} = err as HTTPErrorWithBody;
          assert(body && body.error && body.error.code, 'Unexpected HTTPError body format');
          if (body.error.code === 'ERR-createEnrollment-0015') {
            // @TODO fetch back the enrollment id
            soFar[workerSid] = 'a0R1X0000005ymAUAQ';
          }
          return soFar;
        }
        throw err;
      }
    },
    Promise.resolve({})
  );
  // d({workerIvalisEnrollmentMap});
  const enrollmentsCount = Object.keys(workerIvalisEnrollmentMap).length;
  log.info(`Successfully synced ${chalkNumber(enrollmentsCount)}-enrollment(s) with Ivalis`);
  job.progress(75);

  job.progress(100);
  return {ok: 1, workerIvalisIdMap, workerIvalisEnrollmentMap};
};

export const unscheduleMissionFromIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing "missionSid" in job data');
  const mission = await getMission(missionSid, {
    population: {organization: 1, position: 1}
  });

  const {status, provider, providerId} = mission;
  assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched mission with sid=${missionSid}`);
  if (status !== 'scheduled') {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not scheduled anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0, n: 0}; // ok: 1?
  }

  // d('@TODO');

  job.progress(100);
  return {ok: 1};
};
