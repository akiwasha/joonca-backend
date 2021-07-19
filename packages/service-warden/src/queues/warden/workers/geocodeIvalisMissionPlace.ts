import {googleCombinedSearch} from '@joonca/utils-maps';
import assert from 'assert';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {getMission, updateMission} from 'src/api/joonca';
import {geocodeMission} from 'src/utils';
import log from 'src/utils/logger';

export const geocodeIvalisMissionPlace = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;

  // Fetch & check worker
  assert(missionSid, `Missing missionSid in job data`);
  const mission = await getMission(missionSid);
  assert(mission, `Mission with _sid=${missionSid} not found`);
  return await geocodeMission(mission);
};
