import {Mission} from '@joonca/typings';
import assert from 'assert';
import {fetchEnrollments, fetchMissions, getMonMartinOrg, updateEnrollment} from 'src/api/joonca';
import {connectToMicrosoftGraphAndDownloadExcelFile} from 'src/api/microsoft/services';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import {wardenQueue} from 'src/index';
import {
  areTimesheetCreationConditionsMet,
  createJooncaApplication,
  createJooncaEnrollment,
  createJooncaMission,
  createJooncaTimesheet,
  ExcelMission,
  extractMissionsDataFromExcelFile,
  extractWorkersDataFromExcelFile,
  getCarrefourMissionSalaryFromWorker,
  saveExcelWorkersDataAsLocalJSON,
  searchJooncaWorker
} from 'src/utils';
import logger from 'src/utils/logger';

export const integrateCarrefourData = async () => {
  // ---------@TODO UNCOMMENT THE LINE BELOW-------------
  // await connectToMicrosoftGraphAndDownloadExcelFile();

  const excelMissionsData = await extractMissionsDataFromExcelFile(LOCAL_CARREFOUR_FILE_PATH);
  if (!excelMissionsData) {
    throw new Error('Could not retrieve data from the Carrefour Excel File');
  }
  const {missions: excelMissions, latestVersionDate: latestVersionDateInExcel} = excelMissionsData;
  // const isThereNewDataToProcess = await checkIfThereIsNewDataToProcess(latestVersionDateInExcel);
  const isThereNewDataToProcess = true;
  if (isThereNewDataToProcess) {
    //-------@TODO REMOVE THE SLICE !!!-------
    const newEntries = excelMissions.slice(3, 5);
    await processExcelMissions(newEntries);
    return {isThereNewDataToProcess, newEntries: newEntries.length};
  }
  return {isThereNewDataToProcess};
};

const checkIfThereIsNewDataToProcess = async (latestVersionDateInExcel: Date): Promise<boolean> => {
  const latestVersionDateInDB = await getLatestVersionDateInDB();
  // console.log({latestVersionDateInDB, latestVersionDateInExcel});
  if (!latestVersionDateInDB) {
    // We assume that if latestVersionDateInDB is undefined, that means that there are nothing saved in the DB, so there is data to process
    return true;
  }
  return latestVersionDateInDB < latestVersionDateInExcel;
};

const getLatestVersionDateInDB = async (): Promise<Date | undefined> => {
  const queryParams = {filter: {isCarrefourMission: true}, sort: {'missionCustomerData.versionDate': -1}, limit: 10};
  const latestMissionVersionData = (await fetchMissions(queryParams)) as Mission[] | undefined;
  return (
    latestMissionVersionData?.[0]?.missionCustomerData?.versionDate &&
    new Date(latestMissionVersionData[0].missionCustomerData.versionDate)
  );
};

const processExcelMissions = async (excelMissions: ExcelMission[]) => {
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

  const jooncaMissionsDataFixtureArray = [];
  const jooncaApplicationsDataFixtureArray = [];
  const jooncaEnrollmentsDataFixtureArray = [];

  for (const excelMission of excelMissions) {
    try {
      // -Check if the excelMission corresponds to a mission record in the DB (by checking the sessionNumber)
      const savedMissionsWithSessionNumber = await fetchMissions({
        filter: {'missionCustomerData.sessionNumber': excelMission.Session}
      });

      //Create a new mission in Joonca
      if (savedMissionsWithSessionNumber.length === 0) {
        logger.info(`Creating new Carrefour mission in Joonca  with sessionNumber ${excelMission.Session}.`);
        const jooncaWorker = await searchJooncaWorker(excelMission.Animateur);
        if (jooncaWorker) {
          const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(jooncaWorker);
          const jooncaMissionData = await createJooncaMission(monMartinOrg, excelMission, salary);
          jooncaMissionsDataFixtureArray.push(jooncaMissionData);

          if (workerId && userId) {
            const jooncaApplicationData = await createJooncaApplication(jooncaMissionData, workerId, userId);
            jooncaApplicationsDataFixtureArray.push(jooncaApplicationData);

            assert(jooncaApplicationData.status);
            // @NOTE: Joonca won't generate orderForm from enrollment if mission has been cancelled
            const shouldCreateEnrollment = ['cancelled', 'accepted', 'confirmed'].includes(
              jooncaApplicationData.status
            );
            if (shouldCreateEnrollment) {
              const jooncaEnrollmentData = await createJooncaEnrollment(
                jooncaApplicationData,
                jooncaMissionData,
                workerId,
                userId
              );
              jooncaEnrollmentsDataFixtureArray.push(jooncaEnrollmentData);
              //@NOTE: we either create only the orderform or both the orderform and timesheet
              const shouldCreateTimesheet = areTimesheetCreationConditionsMet(jooncaEnrollmentData, jooncaMissionData);
              if (shouldCreateTimesheet) {
                //create OrderForm + Timesheet
                await wardenQueue.add('createOrderFormAndTimesheetFromEnrollment', {
                  enrollmentSid: jooncaEnrollmentData._sid
                });
              } else {
                //create Orderform only
                await wardenQueue.add('createOrderFormFromEnrollment', {enrollmentSid: jooncaEnrollmentData._sid});
              }
            }
          }
        }
      }

      //Error: duplicate missions
      if (savedMissionsWithSessionNumber.length > 1) {
        throw new Error('Found multiple missions with the same sessionNumber!');
      }

      //Update existing mission in Joonca
      if (savedMissionsWithSessionNumber.length === 1) {
        logger.info(`Updating Carrefour mission in Joonca  with sessionNumber ${excelMission.Session}.`);
        const jooncaMissionData = savedMissionsWithSessionNumber[0];

        const enrollments = await fetchEnrollments({filter: {mission: jooncaMissionData._id}});
        //We pick the first index because there should be only 1 enrollment per mission for all Carrefour missions
        if (enrollments.length > 1) {
          throw new Error('Found multiple enrollments for the same Carrefour mission!');
        }
        const jooncaEnrollmentData = enrollments[0];

        if (jooncaEnrollmentData) {
          const shouldCreateTimesheet = areTimesheetCreationConditionsMet(jooncaEnrollmentData, jooncaMissionData);

          if (shouldCreateTimesheet) {
            //@TODO don't creta timesheet if it exists !
            const jooncaTimesheetData = await createJooncaTimesheet(jooncaEnrollmentData, jooncaMissionData);
            await updateEnrollment(jooncaEnrollmentData._sid, {$set: {timesheet: jooncaTimesheetData._id}});
          }
        }
      }
      // ---IF it is already saved, compare the versionDate saved in both the DB and the Excel,
      // ---- then only update the record if the versionDate in the DB is older than the versionDate of the Excel
      // ---- await updateMission(missionId, {$set: {status: 'elapsed'}});
      // ----checkMissionSalary()
    } catch (error) {
      console.error('Error saving document:', excelMission, error);
    }
  }
};
