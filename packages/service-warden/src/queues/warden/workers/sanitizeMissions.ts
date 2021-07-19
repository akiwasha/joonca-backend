import {Job} from 'bull';
import {fetchMissions, updateMission} from 'src/api/joonca';
import {geocodeMission} from 'src/utils';
import log, {chalkNumber} from 'src/utils/logger';

export const sanitizeMissions = async (job: Job<{missionSid?: string}>) => {
  const {missionSid} = job.data;
  const missions = await fetchMissions({
    filter: missionSid ? {_sid: missionSid} : {isClosed: false},
    projection: {
      _id: 1,
      _sid: 1,
      name: 1,
      internalTitle: 1,
      startsAt: 1,
      endsAt: 1,
      place: 1
    }
  });

  let n = 0;
  for (const mission of missions) {
    const {place} = mission;
    if (!place.provider || place.provider === 'none') {
      await geocodeMission(mission);
      n++;
    }
  }

  log.warn(`Sanitized n=${chalkNumber(n)} missions`);
  return {ok: 1, n};
};
