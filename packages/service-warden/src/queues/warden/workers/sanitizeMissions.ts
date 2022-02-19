import {Job} from 'bull';
import {fetchMissions, sanitizeMission, updateMission} from 'src/api/joonca';
import {geocodeMission} from 'src/utils';
import log, {chalkNumber} from 'src/utils/logger';

export const sanitizeMissions = async (job: Job<{missionSid?: string}>) => {
  const {missionSid} = job.data;
  const missions = await fetchMissions({
    filter: missionSid ? {_sid: missionSid} : {isClosed: false}
  });

  let n = 0;
  for (const mission of missions) {
    const {place} = mission;
    if (!place.provider || place.provider === 'none') {
      await geocodeMission(mission);
      n++;
    }
  }
  for (const mission of missions) {
    if (!mission.minuteCount) {
      await sanitizeMission(mission._sid!);
    }
    if (mission.estimatedDriftHours === null) {
      await updateMission(mission._sid!, {$set: {estimatedDriftHours: 0}});
    }
  }

  log.warn(`Sanitized n=${chalkNumber(n)} missions`);
  return {ok: 1, n};
};
