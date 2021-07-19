import {googleCombinedSearch} from '@joonca/utils-maps';
import assert from 'assert';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {getMission, updateMission} from 'src/api/joonca';
import log from 'src/utils/logger';

export const geocodeIvalisMissionPlace = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;

  // Fetch & check worker
  assert(missionSid, `Missing missionSid in job data`);
  const mission = await getMission(missionSid);
  assert(mission, `Mission with _sid=${missionSid} not found`);

  // Place
  const {internalTitle = ''} = mission;
  const {name, query} = mission.place;
  const placeQuery = query || `${internalTitle.replace('-', '')}, ${name}`;
  log.info(`About to geocode placeName="${placeQuery}"`);
  let place = null;
  try {
    place = await googleCombinedSearch(placeQuery);
  } catch (err) {
    log.warn(`Encountered an error when forwardGeocodePlace for placeQuery="${placeQuery}"\n${err}`);
    return {ok: 0, n: 0};
  }
  if (!place) {
    log.warn(`Failed initial forwardGeocodePlace for placeQuery="${placeQuery}"`);
    return {ok: 0, n: 0};
  }
  await updateMission(missionSid, {$set: {place}});

  return {ok: 1, n: 1};
};
