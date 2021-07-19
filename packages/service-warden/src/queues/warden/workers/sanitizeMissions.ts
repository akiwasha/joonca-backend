import {Job} from 'bull';
import {fetchMissions, updateMission} from 'src/api/joonca';
import {geocodeMission} from 'src/utils';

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

  for (const mission of missions) {
    const {place} = mission;
    if (!place.provider || place.provider === 'none') {
      d({mission});
      await geocodeMission(mission);
    }
    break;
  }
};
