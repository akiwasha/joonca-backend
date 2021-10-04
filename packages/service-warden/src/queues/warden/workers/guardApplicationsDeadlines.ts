import {Application} from '@joonca/typings';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {fetchApplications, revertApplication} from 'src/api/joonca';
import log, {chalkJson} from 'src/utils/logger';

type AnyObject = {[s: string]: any};

const CLIENT_DEFAULT_DEADLINE_WINDOW = 2 * 864e5;

export const guardApplicationDeadlines = async (_job: Job) => {
  const scheduledApplications = await fetchApplications({
    filter: {isClosed: false, workerStatus: 'applying', clientStatus: 'scheduled'},
    projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, clientStatusDeadline: 1}
  });
  log.info(`Fetched ${scheduledApplications.length}-length scheduled applications`);
  const currentDate = new Date();
  const revertedApplications = await scheduledApplications.reduce(
    async (promiseSoFar: Promise<AnyObject>, application: Application) => {
      const soFar = await promiseSoFar;
      const {_sid: applicationSid, clientStatus, clientStatusDate} = application;
      const clientStatusDeadline = new Date(
        application.clientStatusDeadline || new Date(clientStatusDate!).getTime() + CLIENT_DEFAULT_DEADLINE_WINDOW
      );

      if (clientStatusDeadline < currentDate) {
        // @NOTE the mission was never scheduled, we can terminate it
        log.info(
          `About to revert unresponsive scheduled application="${applicationSid}" with clientStatus="${clientStatus}"`
        );
        soFar[applicationSid!] = await revertApplication(applicationSid!);
        return soFar;
      } else {
        log.info(`clientStatusDeadline=${clientStatusDeadline.toISOString()} is not past, skipping ...`);
      }
      return soFar;
    },
    Promise.resolve({})
  );
  const revertedApplicationSids = Object.keys(revertedApplications);

  const result = {ok: 1, n: revertedApplicationSids.length, _sids: revertedApplicationSids};
  log.debug(`guardApplicationDeadlines job ended with result=${chalkJson(result)}`);
  return result;
};
