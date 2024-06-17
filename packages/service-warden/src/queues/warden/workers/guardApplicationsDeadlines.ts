import {Application} from '@joonca/typings';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {fetchApplications, revertApplication, terminateApplication} from 'src/api/joonca';
import log, {chalkJson} from 'src/utils/logger';

type AnyObject = {[s: string]: any};

// const CLIENT_DEFAULT_DEADLINE_WINDOW = 2 * 864e5; // 2days
const CLIENT_DEFAULT_DEADLINE_WINDOW = 10 * 864e5; // 10 days

export const guardApplicationsDeadlines = async (_job: Job) => {
  const scheduledApplications = await fetchApplications({
    filter: {isClosed: false, workerStatus: 'applying', clientStatus: {$in: ['pending', 'scheduled']}},
    projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, clientStatusDeadline: 1},
    population: {mission: {status: 1, isClosed: 1}}
  });
  log.info(`Fetched ${scheduledApplications.length}-length scheduled applications`);
  const currentDate = new Date();
  const updatedApplications = await scheduledApplications.reduce(
    async (promiseSoFar: Promise<AnyObject>, application: Application) => {
      const soFar = await promiseSoFar;
      const {_sid: applicationSid, clientStatus, clientStatusDate, mission} = application;

      if (mission.isClosed || ['elapsed'].includes(mission.status)) {
        log.info(`About to terminate application="${applicationSid}" with clientStatus="${clientStatus}"`);
        soFar[applicationSid!] = {action: 'terminate', result: await terminateApplication(applicationSid!)};
        return soFar;
      }

      if (clientStatus === 'scheduled') {
        const clientStatusDeadline = new Date(
          application.clientStatusDeadline || new Date(clientStatusDate!).getTime() + CLIENT_DEFAULT_DEADLINE_WINDOW
        );
        if (clientStatusDeadline < currentDate) {
          // @NOTE the mission was never scheduled, we can terminate it
          log.info(
            `About to revert unresponsive scheduled application="${applicationSid}" with clientStatus="${clientStatus}"`
          );
          soFar[applicationSid!] = {action: 'revert', result: await revertApplication(applicationSid!)};
          return soFar;
        } else {
          log.info(`clientStatusDeadline=${clientStatusDeadline.toISOString()} is not past, skipping ...`);
        }
      }

      return soFar;
    },
    Promise.resolve({})
  );
  const updatedApplicationsSids = Object.keys(updatedApplications);

  const result = {ok: 1, n: updatedApplicationsSids.length, _sids: updatedApplicationsSids};
  log.debug(`guardApplicationsDeadlines job ended with result=${chalkJson(result)}`);
  return result;
};
