import {DateLike} from '@joonca/typings';
import {fetchMissions, getMonMartinOrg} from 'src/api/joonca';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import {parseExcelFile} from '../excel';
import logger from '../logger';
import {extractWorkersDataFromExcelFile, saveExcelWorkersDataAsLocalJSON} from './excelWorkers';
import {ProcessResult} from './types';
import {searchJooncaWorker} from './workers';
import {processMissionCreationWorkflow, processMissionUpdateWorkflow} from './workflow';

const CARREFOUR_EXCEL_MISSIONS_SHEETNAME = 'Source';

export type ExcelMission = {
  VersionDate: DateLike;
  Session: string;
  'Etat Session': 'Annulée' | 'Clôturée' | 'Confirmée' | 'Convoquée' | 'Facturée' | 'Prescripteur validé';
  Libellé: string;
  Debut: Date;
  Lieu: string;
  Animateur: string;
};

export const processExcelMissions = async (excelMissions: ExcelMission[], processResult: ProcessResult) => {
  //-------------@TODO comment the following line-------------
  // fs.writeFileSync(join(__dirname, 'excelMissions.json'), JSON.stringify(excelMissions, null, 2));

  const monMartinOrg = await getMonMartinOrg();
  if (!monMartinOrg) {
    throw new Error('Could not get monMartinOrg!');
  }
  const excelWorkersData = await extractWorkersDataFromExcelFile(LOCAL_CARREFOUR_FILE_PATH);

  if (!excelWorkersData) {
    throw new Error('Could not get workers data from Excel!');
  }

  saveExcelWorkersDataAsLocalJSON(excelWorkersData);

  for (const excelMission of excelMissions) {
    try {
      // Each mission has a unique sessionNumber provided by Carrefour
      const savedMissionsWithSessionNumber = await fetchMissions({
        filter: {'missionCustomerData.sessionNumber': excelMission.Session}
      });
      if (savedMissionsWithSessionNumber.length > 1) {
        throw new Error('Found multiple missions with the same sessionNumber!');
      }

      const jooncaWorker = await searchJooncaWorker(excelMission.Animateur);
      //If worker is not registered in Joonca, abort
      if (!jooncaWorker) {
        continue;
      }

      if (savedMissionsWithSessionNumber.length === 0) {
        await processMissionCreationWorkflow(excelMission, jooncaWorker, monMartinOrg, processResult);
      }

      //UPDATE STAGE - Update existing mission in Joonca
      //We have to check if worker has changed, if mission status/startDate/location has changed, if timesheet exists
      if (savedMissionsWithSessionNumber.length === 1) {
        const currentJooncaMission = savedMissionsWithSessionNumber[0];
        if (currentJooncaMission.isClosed) {
          logger.error(
            `Carrefour mission with sessionNumber ${excelMission.Session} is already closed. Aborting update...`
          );
          continue;
        }
        await processMissionUpdateWorkflow(currentJooncaMission, excelMission, jooncaWorker, processResult);
      }
    } catch (error) {
      console.error('processExcelMissions failed:', excelMission, error);
    }
  }

  return processResult;
};

export const extractMissionsDataFromExcelFile = async (
  filePath: string
): Promise<{missions: ExcelMission[]; latestVersionDate: Date} | undefined> => {
  if (!filePath) {
    throw new Error('filePath must not be empty!');
  }
  try {
    const jsonData = parseExcelFile(filePath, {header: 1, range: 13, sheetName: CARREFOUR_EXCEL_MISSIONS_SHEETNAME});
    const rawMissionsData = mapJsonToMissionObjects(jsonData);
    const mostRecentVersionDate = getLatestVersionDate(rawMissionsData);

    return {missions: rawMissionsData, latestVersionDate: mostRecentVersionDate};
  } catch (e) {
    throw new Error(`extractMissionsDataFromExcelFile function failed! ${e}`);
  }
};

const mapJsonToMissionObjects = (data: string[][]): ExcelMission[] => {
  return data
    .map((row) => {
      const debutDate = new Date(row[5]);

      if (debutDate > new Date('2024-12-15')) {
        return {
          VersionDate: row[0],
          Session: row[2].toString(),
          'Etat Session': row[3],
          Libellé: row[4],
          Debut: debutDate,
          Lieu: row[6],
          Animateur: row[8]
        };
      } else {
        return null;
      }
    })
    .filter(Boolean) as unknown as ExcelMission[];
};

const getLatestVersionDate = (missionsData: ExcelMission[]): Date => {
  const mostRecentVersionDateString = missionsData.reduce((max, currentItem) => {
    const maxDate = new Date(max.VersionDate);
    const currentDate = new Date(currentItem.VersionDate);

    return maxDate > currentDate ? max : currentItem;
  }).VersionDate;

  return new Date(mostRecentVersionDateString);
};
