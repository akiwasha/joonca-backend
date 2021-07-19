import {Job} from 'bull';
import {fetchMissions, updateMission} from 'src/api/joonca';
import {Mission} from '@joonca/typings';
import {googleCombinedSearch} from '@joonca/utils-maps';
import log from 'src/utils/logger';

export const geocodeMission = async (mission: Mission) => {
  const {_sid: missionSid, internalTitle = ''} = mission;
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
  await updateMission(missionSid!, {$set: {place}});
  return {ok: 1, n: 1};
};
