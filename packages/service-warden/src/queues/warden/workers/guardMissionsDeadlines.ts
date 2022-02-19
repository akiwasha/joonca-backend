import {Job} from 'bull';
import 'dayjs/locale/fr';
import {fetchEnrollments, fetchPastMissions, terminateMission, updateMission} from 'src/api/joonca';
import log from 'src/utils/logger';

const ONE_HOUR = 36e5;

export const guardMissionsDeadlines = async (job: Job) => {
  // const {id, name, data, queue} = job;

  const pastMissions = await fetchPastMissions({
    filter: {status: {$in: ['published', 'scheduled', 'started', 'elapsed']}},
    projection: {_id: 1, _sid: 1, organization: 1, status: 1, startsAt: 1, endsAt: 1},
    population: {organization: {name: 1, contactEmail: 1}}
  });

  log.info(`Fetched ${pastMissions.length}-length past missions`);

  const updatedMissions = await pastMissions.reduce(async (promiseSoFar: Promise<any>, mission: any) => {
    const soFar = await promiseSoFar;
    const {_id: missionId, _sid: missionSid, status: missionStatus} = mission;
    const currentDate = new Date();

    d('in');
    if (missionStatus === 'published') {
      // @NOTE the mission was never scheduled, we can terminate it
      log.info(`About to terminate un-scheduled mission="${missionSid}" with missionStatus="${missionStatus}"`);
      soFar[missionSid] = await terminateMission(missionSid);
      return soFar;
    } else if (missionStatus === 'scheduled') {
      // @NOTE the mission was scheduled, we should wait (how many days??)
      // We can already terminate non-closed and confirmed applications to cleanup

      const missionEnrollments = await fetchEnrollments({
        filter: {mission: missionId},
        // filter: {mission: missionId, $or: [{isClosed: false}, {workerStatus: 'confirmed'}]},
        projection: {_sid: 1, status: 1, isClosed: 1}
      });
      log.info(`Fetched ${missionEnrollments.length}-length related enrollments`);
      if (!missionEnrollments.length) {
        log.info(`About to terminate scheduled mission="${missionSid}" with no enrollments`);
        soFar[missionSid] = await terminateMission(missionSid);
        return soFar;
      }
      log.info(
        `Skip termination of scheduled mission="${missionSid}" due ${missionEnrollments.length}-length existing enrollments`
      );

      // We should flag the mission as started
      const startsAt = new Date(mission.startsAt);
      const endsAt = new Date(mission.endsAt);
      if (endsAt.getTime() + ONE_HOUR <= currentDate.getTime()) {
        log.info(`Flagged mission="${missionSid}" as elapsed`);
        await updateMission(missionId, {$set: {status: 'elapsed'}});
      } else if (startsAt.getTime() <= currentDate.getTime()) {
        log.info(`Flagged mission="${missionSid}" as started`);
        await updateMission(missionId, {$set: {status: 'started'}});
      }

      return soFar;
    }
    return soFar;
  }, Promise.resolve({}));
  d('out');

  const updatedMissionsSids = Object.keys(updatedMissions);
  return {ok: 1, n: updatedMissionsSids.length, result: updatedMissionsSids};
};
