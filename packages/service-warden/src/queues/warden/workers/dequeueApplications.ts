import {notificationsQueue} from '@joonca/bridge-notifications';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {groupBy} from 'lodash';
import {fetchApplications, fetchEnrollments, getMission, updateApplication} from 'src/api/joonca';
import log, {chalkJson, chalkNumber, chalkString} from 'src/utils/logger';

export const dequeueApplications = async (job: Job<{missionSid?: string}>) => {
  const {missionSid} = job.data;
  const filter = {isClosed: false, workerStatus: 'applying', clientStatus: 'queued'};
  if (missionSid) {
    const mission = await getMission(missionSid, {
      projection: {_id: 1, _sid: 1}
    });
    // @ts-expect-error
    filter.mission = mission._id;
  }
  const allQueuedApplications = await fetchApplications({
    filter: {isClosed: false, workerStatus: 'applying', clientStatus: 'queued'},
    projection: {_id: 1, _sid: 1, mission: 1, clientStatus: 1, clientStatusDate: 1},
    sort: {clientStatusDate: 1}
  });
  log.info(`Fetched ${chalkNumber(allQueuedApplications.length)}-length queued applications`);
  const queuedApplicationsByMission = groupBy(allQueuedApplications, 'mission');
  const dequeuedApplicationSids: string[] = [];
  for (const missionId of Object.keys(queuedApplicationsByMission)) {
    const mission = await getMission(missionId, {
      projection: {_id: 1, _sid: 1, headCount: 1, status: 1}
    });
    const {_sid, headCount} = mission;
    const missionEnrollments = await fetchEnrollments({
      filter: {mission: missionId},
      projection: {_id: 1, _sid: 1, isClosed: 1}
    });
    const activeMissionEnrollments = missionEnrollments.filter(({isClosed}) => !isClosed);
    if (activeMissionEnrollments.length >= headCount) {
      continue;
    }
    const availableHeadCount = headCount - activeMissionEnrollments.length;
    log.info(
      `Mission with _sid=${chalkString(_sid)}, with a ${chalkNumber(headCount)}-headCount has ${chalkNumber(
        activeMissionEnrollments.length
      )}/${chalkNumber(missionEnrollments.length)} active enrollments, ${chalkNumber(
        availableHeadCount
      )}-headCount available ...`
    );
    const scheduledApplications = await fetchApplications({
      filter: {mission: missionId, workerStatus: {$in: ['applying', 'confirmed']}, clientStatus: 'scheduled'},
      projection: {_id: 1, _sid: 1}
    });
    const overflowScheduledCount = scheduledApplications.length - missionEnrollments.length;
    log.info(
      `Mission with _sid=${chalkString(_sid)} has ${chalkNumber(
        scheduledApplications.length
      )} scheduled applications, with currently ${chalkNumber(overflowScheduledCount)}/${chalkNumber(
        availableHeadCount
      )} already over-scheduled headCount`
    );
    const headCountToDequeue = availableHeadCount - overflowScheduledCount;
    if (headCountToDequeue <= 0) {
      continue;
    }
    const queuedApplications = queuedApplicationsByMission[missionId];
    log.info(
      `Warden detected that ${chalkNumber(headCountToDequeue)}-application(s) can be dequeued for mission=${chalkString(
        mission._sid
      )}`
    );
    const eligibleApplications = queuedApplications.slice(0, headCountToDequeue);
    // d({eligibleApplications});
    // return;
    for (const application of eligibleApplications) {
      log.info(
        `Warden is dequeuing application with _sid=${chalkString(application._sid)} for mission=${chalkString(
          mission._id
        )} ...`
      );
      const nextClientStatus = mission.status === 'scheduled' ? 'scheduled' : 'accepted';
      await updateApplication(application._sid!, {clientStatus: nextClientStatus});
      dequeuedApplicationSids.push(application._sid!);
      await notificationsQueue.add('notifyWorkerAboutAcceptedApplication', {applicationSid: application._sid});
    }
  }
  if (dequeuedApplicationSids.length) {
    log.info(`${chalkNumber(dequeuedApplicationSids.length)}-application(s) have been dequeued`);
  }
  const result = {ok: 1, n: dequeuedApplicationSids.length, _sids: dequeuedApplicationSids};
  log.debug(`dequeueApplications job ended with result=${chalkJson(result)}`);
  return result;
};
