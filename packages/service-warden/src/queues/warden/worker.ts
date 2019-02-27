// import dayjs from 'dayjs';
// import assert from 'assert';
import {Job, DoneCallback} from 'bull';
import log from '@joonca/utils-logger';
import {fetchPastMissions, terminateMission} from 'src/api/joonca';

type AnyObject = {[s: string]: any};

export const guardMissionDeadlines = async (job: Job) => {
  // const {id, name, data, queue} = job;

  const pastMissions = await fetchPastMissions({
    projection: {_sid: 1, organization: 1, status: 1},
    population: {organization: {name: 1, contactEmail: 1}}
  });

  const terminatedMissions = await pastMissions.reduce(async (promiseSoFar: Promise<AnyObject>, mission: AnyObject) => {
    const soFar = await promiseSoFar;
    soFar[mission._sid] = await terminateMission(mission._sid);
    return soFar;
  }, Promise.resolve({}));

  const terminatedMissionSids = Object.keys(terminatedMissions);
  return {ok: 1, n: terminatedMissionSids.length, result: terminatedMissionSids};
};

export default async (job: Job, done: DoneCallback) => {
  const {id, name, data} = job;
  log.info(`Processing job with id="${id}" and name="${name}"...`);
  try {
    switch (name) {
      case 'guardMissionDeadlines': {
        const res = await guardMissionDeadlines(job);
        done(null, res);
        break;
      }
      // case 'notifyApplicationUpdate': {
      //   const res = await notifyApplicationUpdate(job);
      //   done(null, res);
      //   break;
      // }
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    done(err);
    return;
  }
};
