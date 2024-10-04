import {DateLike} from '@joonca/typings';
import {parseExcelFile} from '../excel';
import {fetchMissions, getMonMartinOrg, updateMission} from 'src/api/joonca';
import {extractWorkersDataFromExcelFile, saveExcelWorkersDataAsLocalJSON} from './excelWorkers';
import logger from '../logger';
import {
  getCarrefourMissionSalaryFromWorker,
  getCurrentJooncaWorker,
  handleWorkerUpdate,
  searchJooncaWorker
} from './workers';
import {createJooncaMission, setMissionUpdateQuery} from './missions';
import {createJooncaApplication} from './applications';
import assert from 'assert';
import {createJooncaEnrollment} from './enrollments';
import {handleOrderFormAndTimesheetCreation} from './timesheets';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';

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

export const processExcelMissions = async (excelMissions: ExcelMission[]) => {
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

  const jooncaMissionsFixture = [];
  const jooncaApplicationsFixture = [];
  const jooncaEnrollmentsFixture = [];
  let newEntriesCount = 0;
  let updatedEntriesCount = 0;

  for (const excelMission of excelMissions) {
    try {
      // -Check if the excelMission corresponds to a mission record in the DB (by checking the sessionNumber)
      const savedMissionsWithSessionNumber = await fetchMissions({
        filter: {'missionCustomerData.sessionNumber': excelMission.Session}
      });

      //CREATION STAGE - Create a new mission in Joonca
      //@NOTE: each time a mission is created during the "creation stage", an application and enrollment+orderForm are also created
      if (savedMissionsWithSessionNumber.length === 0) {
        const jooncaWorker = await searchJooncaWorker(excelMission.Animateur);
        if (jooncaWorker) {
          logger.info(`Creating new Carrefour mission in Joonca  with sessionNumber ${excelMission.Session}.`);
          const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(jooncaWorker);
          newEntriesCount++;
          const jooncaMission = await createJooncaMission(monMartinOrg, excelMission, salary);
          jooncaMissionsFixture.push(jooncaMission);
          if (!workerId || !userId) {
            continue;
          }
          const jooncaApplication = await createJooncaApplication(jooncaMission, workerId, userId);
          jooncaApplicationsFixture.push(jooncaApplication);

          assert(jooncaMission.status);
          // @NOTE: Joonca won't generate orderForm from enrollment if mission has been cancelled
          const shouldCreateEnrollment = ['scheduled'].includes(jooncaMission.status);
          // const shouldCreateEnrollment = ['cancelled', 'accepted', 'confirmed'].includes(jooncaApplication.status);
          if (shouldCreateEnrollment) {
            const jooncaEnrollment = await createJooncaEnrollment(jooncaApplication, jooncaMission, workerId, userId);
            jooncaEnrollmentsFixture.push(jooncaEnrollment);
            //@NOTE: either the orderform alone or both the orderform and timesheet will be created
            await handleOrderFormAndTimesheetCreation(jooncaEnrollment, jooncaMission);
          }
        }
      }

      //Error: duplicate missions
      if (savedMissionsWithSessionNumber.length > 1) {
        throw new Error('Found multiple missions with the same sessionNumber!');
      }

      //UPDATE STAGE - Update existing mission in Joonca
      //We have to check if worker has changed, if mission status/startDate/location has changed, if timesheet exists
      if (savedMissionsWithSessionNumber.length === 1) {
        const jooncaMission = savedMissionsWithSessionNumber[0];
        if (jooncaMission.isClosed) {
          logger.error(
            `Carrefour mission with sessionNumber ${excelMission.Session} is already closed. Aborting update...`
          );
          continue;
        }
        const jooncaWorkerFromExcel = await searchJooncaWorker(excelMission.Animateur);

        if (jooncaWorkerFromExcel) {
          logger.info(`Updating Carrefour mission in Joonca  with sessionNumber ${excelMission.Session}.`);
          updatedEntriesCount++;
          const currentJooncaWorker = await getCurrentJooncaWorker(jooncaMission);
          const isWorkerReplaced = jooncaWorkerFromExcel._id !== currentJooncaWorker._id;
          const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(jooncaWorkerFromExcel);

          if (isWorkerReplaced) {
            // handle worker replacement updates on mission, application, enrollment, orderForm and timesheet
            await handleWorkerUpdate(jooncaMission, excelMission, {salary, userId, workerId});
          } else {
            //Mission update
            const jooncaMissionUpdate = setMissionUpdateQuery(excelMission, jooncaMission, {
              isWorkerReplaced: false
            });
            await updateMission(jooncaMission._sid!, jooncaMissionUpdate);
          }
        }
      }
    } catch (error) {
      console.error('processExcelMissions failed:', excelMission, error);
    }
  }

  return {newEntriesCount, updatedEntriesCount};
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
