import type {Mission} from '@joonca/typings';
import * as Sentry from '@sentry/node';
import assert from 'assert';
import {Job} from 'bull';
import {HTTPError, Response} from 'got';
import createError from 'http-errors';
import {get, pick} from 'lodash';
import {writeFile} from 'fs/promises';
import {
  acknowledgeNotifications as acknowledgeIvalisNotifications,
  getOrder as getIvalisOrder,
  replyOrder as replyIvalisOrder
} from 'src/api/ivalis';
import {createIvalisErpClient, NTLMSecurityAuth} from 'src/api/ivalis-erp';
import {IvalisEprDocument} from 'src/api/ivalis-erp/typings';
import {
  cancelMission,
  createMission,
  endMission,
  fetchMissions,
  findMission,
  getMission,
  scheduleMission,
  rescheduleMission,
  updateMission,
  fetchInvoices,
  getInvoice
} from 'src/api/joonca';
import client from 'src/api/joonca/client';
import {IS_PROD} from 'src/config/env';
import {castIvalisOrderAsMission, castJooncaInvoice} from 'src/utils/casting';
import log, {chalk, chalkError, chalkJson, chalkString} from 'src/utils/logger';

interface HTTPErrorWithBody extends HTTPError {
  body?: {[s: string]: any};
  statusCode?: number;
}

const safeAcknowledgeIvalisNotifications = async (notificationIds: string[]) => {
  try {
    await acknowledgeIvalisNotifications(notificationIds);
  } catch (err) {
    log.warn(`Failed to acknowledge notifications! with err=${chalkError(err)}`);
  }
};

export const createMissionFromIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId, notificationIds} = data;
  log.debug(`About to create mission from ivalis order=${chalkString(recordId)} `);
  const order = await getIvalisOrder(recordId);
  const {status} = order;
  job.progress(25);
  if (status === 'cancelled') {
    // Nothing to do as it has already been cancelled by ivalis?
    job.progress(100);
    await safeAcknowledgeIvalisNotifications(notificationIds);
    return {ok: 1, n: 0};
  }
  let mission;
  try {
    mission = await castIvalisOrderAsMission(order);
  } catch (err) {
    log.warn(`Failed to cast order=${chalkString(recordId)} as a mission from err=${chalkError(err)}`);
    if (IS_PROD) {
      Sentry.captureException(err);
    }
    job.progress(100);
    return {ok: 0, n: 0};
  }
  job.progress(50);
  let result;
  try {
    result = await createMission(mission);
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode = 500} = err as HTTPErrorWithBody;
      // Order already exists
      if (statusCode === 409) {
        job.progress(100);
        await safeAcknowledgeIvalisNotifications(notificationIds);
        return {ok: 1, n: 0};
      }
    }
    throw err;
  }
  const {_id: missionId, _sid: missionSid} = result;
  if (status === 'pending') {
    job.progress(75);
    await replyIvalisOrder(recordId, true, {idExternal: missionSid, reply: {comment: JSON.stringify({})}});
  }
  // Acknowledge source notification
  await safeAcknowledgeIvalisNotifications(notificationIds);
  // Return final result
  job.progress(100);
  return {ok: 1, n: 1, _id: missionId, _sid: missionSid};
};

const REBUILD_DEFAULT_PROJECTION = {
  internalTitle: 1,
  internalReference: 1,
  internalDetails: 1,
  privateDetails: 1,
  publicDetails: 1
};

export const rebuildMissionDetailsFromIvalis = async (job: Job) => {
  const {id, name, data} = job;
  const projection = data.projection || REBUILD_DEFAULT_PROJECTION;
  log.debug(`About to rebuild mission details from ivalis with projection order=${chalkJson(projection)} `);
  const missions = await fetchMissions({
    filter: {provider: 'ivalis'},
    projection: {...projection, _sid: 1, provier: 1, providerId: 1}
  });
  await missions.reduce(async (promiseSoFar: Promise<{[s: string]: unknown}>, mission: Partial<Mission>) => {
    const soFar = await promiseSoFar;
    const {_sid: missionSid, providerId} = mission;
    try {
      const order = await getIvalisOrder(providerId);
      const updatedMission = await castIvalisOrderAsMission(order);
      const payload = pick(updatedMission, Object.keys(projection));
      soFar[missionSid] = await updateMission(missionSid, payload);
      return soFar;
    } catch (err) {
      return soFar;
    }
  }, Promise.resolve({}));
};

export const updateMissionFromIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId, notificationIds} = data;
  assert(recordId, 'Missing recordId in job.data');
  const order = await getIvalisOrder(recordId);
  const {status} = order;
  log.warn(`About to update ivalis order=${chalkString(recordId)} with status=${chalkString(status)}`);
  // Nothing to do as it was rejected by us
  if (status === 'rejected') {
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 1, n: 0};
  }
  const missions = await findMission({
    filter: {provider: 'ivalis', providerId: recordId},
    projection: {_id: 1, _sid: 1, isClosed: 1, status: 1, dateSlots: 1}
  });
  if (!missions.length) {
    log.warn(`Failed to find order=${chalkString(recordId)} as a an existing mission in Joonca`);
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 0, n: 0};
  }
  assert(missions.length <= 1, `Found multiple missions for recordId=${recordId}`);
  const {_id: missionId, _sid: missionSid, isClosed, dateSlots: existingDateSlots} = missions[0];
  assert(missionSid);
  // Propagate cancellation to joonca
  // Mission has been cancelled by Ivalis
  if (status === 'cancelled') {
    try {
      await cancelMission(missionSid);
    } catch (err) {
      if (err instanceof HTTPError) {
        const {statusCode, statusMessage, body} = err.response as Response<{error: string}>; // {"error":"Mission is already closed"}
        // log.warn(`ERROR: ${JSON.stringify([statusCode, statusMessage, body])}`);
        if (statusCode === 400 && String(body?.error).includes('Mission is already closed')) {
          // Nothing to do
        } else {
          throw err;
        }
      } else {
        throw err;
      }
    }
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 1, n: 1};
  }
  // Propagate enrollmentDeadline to joonca
  // Mission is now refusing any enrollment (usualy -2H)
  if (status === 'locked') {
    try {
      await scheduleMission(missionSid);
    } catch (err) {
      // Already closed?
      log.warn(
        `Failed to schedule order=${chalkString(recordId)} related mission=${chalkString(
          missionSid
        )} with err=${chalkError(err)}`
      );
    }
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 1, n: 1};
  }

  // Propagate update to joonca
  // Mission has new information
  if (status === 'accepted') {
    let mission;
    try {
      mission = await castIvalisOrderAsMission(order);
    } catch (err) {
      log.warn(`Failed to cast order=${chalkString(recordId)} as a mission from err=${chalkError(err)}`);
      job.progress(100);
      return {ok: 0, n: 0};
    }
    job.progress(50);
    // Check if we have a new schedule
    if (JSON.stringify(mission.dateSlots) !== JSON.stringify(existingDateSlots)) {
      log.warn(`Mission dateSlots have changed! Rescheduling...`);
      await rescheduleMission(missionSid, mission);
      // await rescheduleMission(missionSid, mission); // @WTF babel?
    } else {
      await updateMission(missionSid, mission);
    }
    // Return final result
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 1, n: 1, _id: missionId, _sid: missionSid};
  }

  // Propagate update to joonca
  // Mission has ended properly
  if (status === 'closed') {
    job.progress(50);
    if (isClosed) {
      // Already closed, nothing to do
      await safeAcknowledgeIvalisNotifications(notificationIds);
      job.progress(100);
      return {ok: 1, n: 0};
    }
    await endMission(missionSid);
    // Return final result
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 1, n: 1, _id: missionId, _sid: missionSid};
  }

  throw createError(400, `Updated order status="${status}" unhandled`);
};

// @deprecated
// export const scheduleMissionFromIvalisOrder = async (job: Job) => {
//   const {id, name, data} = job;
//   const {missionSid} = data;
//   assert(missionSid, 'Missing "missionSid" in job data');
//   const mission = await getMission(missionSid, {
//     population: {organization: 1, position: 1}
//   });

//   const {status, provider, providerId} = mission;
//   assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched mission with sid=${missionSid}`);
//   if (status !== 'scheduled') {
//     log.warn(
//       `Mission status for mission=${chalkString(missionSid)} is not scheduled anymore, status=${chalkString(
//         status
//       )} instead`
//     );
//     return {ok: 0, n: 0}; // ok: 1?
//   }

//   // @NOTE create joonca enrollment?
//   const applications = await fetchMissionApplications(missionSid, {
//     filter: {clientStatus: 'accepted'},
//     population: {user: 1, worker: 1}
//   });
//   log.info(`Successfully fetch mission with _sid=${chalkString(missionSid)}`);
//   job.progress(25);

//   // Create every worker as an Ivalis person
//   const workerIvalisIdMap = await applications.reduce(async (promiseSoFar: Promise<any>, application) => {
//     const soFar = await promiseSoFar;
//     const {_sid: applicationSid, clientStatus, user, worker} = application;
//     const {_sid: workerSid} = worker;
//     assert(
//       clientStatus === 'accepted',
//       `Invalid clientStatus="${clientStatus}" in fetched mission application with sid=${applicationSid}`
//     );
//     // @TODO drop-me when deep population is working
//     worker.user = user;
//     // Check if we have an existing Ivalis person
//     if (worker.providers && worker.providers.ivalis) {
//       soFar[workerSid] = worker.providers.ivalis;
//       return soFar;
//     }
//     // If not create it!
//     const ivalisPerson = castWorkerAsIvalisPerson(worker);
//     try {
//       const ivalisRes = await createIvalisPerson(ivalisPerson);
//       const {id: ivalisPersonId} = ivalisRes.person;
//       const createdAt = new Date();
//       log.info(
//         `Successfully created worker=${chalkString(workerSid)} in Ivalis with id=${chalkString(ivalisPersonId)}`
//       );
//       // Update joonca provider
//       await updateWorker(workerSid, {
//         $set: {'providers.ivalis': {id: ivalisPersonId, createdAt, updatedAt: createdAt}}
//       });
//       soFar[workerSid] = ivalisPersonId;
//       return soFar;
//     } catch (err) {
//       if (err instanceof HTTPError) {
//         const {body = {}} = err as HTTPErrorWithBody;
//         assert(body && body.error && body.error.code, 'Unexpected HTTPError body format');
//         if (body.error.code === 'ERR-createPerson-0005') {
//           // @TODO fetch back the person id
//           // soFar[workerSid] = '0031X000005hwwtQAA';
//           throw createError(501, body.error.code);
//         }
//         return soFar;
//       }
//       throw err;
//     }
//   }, Promise.resolve({}));
//   const workersCount = Object.keys(workerIvalisIdMap).length;
//   log.info(`Successfully synced ${chalkNumber(workersCount)}-worker(s) with Ivalis`);
//   job.progress(50);

//   // Then create an enrollment for everyPerson
//   const workerIvalisEnrollmentMap = await Object.keys(workerIvalisIdMap).reduce(
//     async (promiseSoFar: Promise<any>, workerSid) => {
//       const soFar = await promiseSoFar;
//       const personId = workerIvalisIdMap[workerSid];
//       const enrollment = {
//         personId,
//         orderId: providerId,
//         idExternal: workerSid,
//         additionalPerson: false,
//         hourlyRate: MINIMUM_SALARY, // @TODO
//         comment: JSON.stringify({missionSid})
//       };
//       try {
//         const ivalisRes = await createIvalisEnrollment(enrollment);
//         const {id: ivalisEnrollmentId} = ivalisRes.enrollment;
//         // Update joonca provider
//         await updateApplication(workerSid, {
//           $set: {providerId: ivalisEnrollmentId}
//         });
//         soFar[workerSid] = ivalisRes.enrollment.id;
//         return soFar;
//       } catch (err) {
//         if (err instanceof HTTPError) {
//           const {body = {}} = err.response;
//           assert(body && body.error && body.error.code, 'Unexpected HTTPError body format');
//           if (body.error.code === 'ERR-createEnrollment-0015') {
//             // @TODO fetch back the enrollment id
//             soFar[workerSid] = 'a0R1X0000005ymAUAQ';
//           }
//           return soFar;
//         }
//         throw err;
//       }
//     },
//     Promise.resolve({})
//   );
//   // d({workerIvalisEnrollmentMap});
//   const enrollmentsCount = Object.keys(workerIvalisEnrollmentMap).length;
//   log.info(`Successfully synced ${chalkNumber(enrollmentsCount)}-enrollment(s) with Ivalis`);
//   job.progress(75);

//   job.progress(100);
//   return {ok: 1, workerIvalisIdMap, workerIvalisEnrollmentMap};
// };

export const unscheduleMissionFromIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing "missionSid" in job data');
  log.debug(`About to unschedule mission with sid=${chalkString(missionSid)} from ivalis order`);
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

export const publishInvoiceToIvalis = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {invoiceSid, auth} = data;
  let value = null;

  log.debug(`About to publish invoice with sid=${chalkString(invoiceSid)} to ivalis`);
  assert(invoiceSid, `Missing invoiceSid in job data`);
  const invoice = await getInvoice(invoiceSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(invoice, `Invoice with _sid=${invoiceSid} not found`);

  const ivalisInvoice = castJooncaInvoice(invoice);
  try {
    const results = await publishIvalisInvoice(ivalisInvoice, auth);
    log.info(
      `Successfully published invoice with sid=${chalkString(invoiceSid)} to ivalis, got results=${chalkJson(results)}`
    );
    return {ok: results.ok, value};
  } catch (err) {
    log.info(`Failed to publish invoice with sid=${chalkString(invoiceSid)} to ivalis, got error=${chalkError(err)}`);
    throw err;
  }
};

export const publishAllInvoicesToIvalis = async (job: Job) => {
  const {id, name: jobName, data} = job;
  let value = null;

  log.debug(`About to publish all invoices to ivalis`);
  const invoices = await fetchInvoices({
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1},
    sort: {createdAt: -1}
  });
  assert(Array.isArray(invoices) && invoices.length, `Invalid invoices array`);

  let n = 0;
  for (const invoice of invoices) {
    const ivalisInvoice = castJooncaInvoice(invoice);
    // d({ivalisInvoice});
    // writeFile(`./tmp/${ivalisInvoice.DocumentDate}-${ivalisInvoice.No}.json`, JSON.stringify(ivalisInvoice, null, 2));
    const results = await publishIvalisInvoice(ivalisInvoice);
    n++;
    if (n >= 1) {
      break;
    }
  }
  return {ok: 1, n, value};
};

const publishIvalisInvoice = async (invoice: IvalisEprDocument, auth?: NTLMSecurityAuth): Promise<{ok: 0 | 1}> => {
  const client = await createIvalisErpClient('WSJOONCA', auth);
  const params = {
    _XmlPort: {
      Document: {
        // @NOTE namespace override
        attributes: {
          xmlns: 'urn:microsoft-dynamics-nav/xmlports/x50001'
        },
        ...invoice
      }
    }
  };
  try {
    const results = await client.CreateDocumentAsync(params);
    assert(Array.isArray(results), 'Unexpected non-array SOAP client response');
    // assert(results.length === 4);
    const [result] = results;
    // d({results});
    assert(result.return_value === 'OK', `Unexpected non-OK return_value ${result.return_value}`);
    return {ok: 1};
  } catch (err) {
    const {faultcode, faultstring} = get(err, 'root.Envelope.Body.Fault', {});
    switch (faultcode) {
      case 'a:Microsoft.Dynamics.Nav.Types.Exceptions.NavCSideException': {
        if (
          faultstring.$value.startsWith('The JOONCA Doc. Line already exists.') ||
          faultstring.$value.startsWith('The JOONCA Doc. Header already exists.')
        ) {
          log.warn(
            `Invoice with sid ${chalkString(invoice.JooncaID)} already exists in the ERP database, skipping ...`
          );
          return {ok: 1};
        }
        // d({params});
        throw err;
      }
      default:
        // d({params});
        throw err;
    }
  }
};
