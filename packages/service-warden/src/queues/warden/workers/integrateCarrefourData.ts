import {Mission} from '@joonca/typings';
import {fetchEnrollments, fetchMissions, fetchOrderForms} from 'src/api/joonca';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import {
  checkIfMissionIsFinished,
  createJooncaTimesheet,
  ExcelMission,
  extractMissionsDataFromExcelFile,
  isSecondDateOlder,
  processExcelMissions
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

  /** Processing Excel file updates */
  const latestVersionDateInDB = await getLatestVersionDateInDB();
  // looking for updates on the Excel files by checking the VersionDate cell
  const isThereNewDataToProcessFromExcel = await isSecondDateOlder(latestVersionDateInExcel, latestVersionDateInDB);

  let newOrUpdatedExcelMissions: ExcelMission[] = [];
  let newJooncaEntriesCount = 0;
  let updatedJooncaEntriesCount = 0;

  if (isThereNewDataToProcessFromExcel) {
    newOrUpdatedExcelMissions = excelMissions;
    if (latestVersionDateInDB) {
      newOrUpdatedExcelMissions = excelMissions.filter(
        (mission) => new Date(mission.VersionDate) > latestVersionDateInDB
      );
    }

    const {newEntriesCount, updatedEntriesCount} = await processExcelMissions(newOrUpdatedExcelMissions);
    newJooncaEntriesCount = newEntriesCount;
    updatedJooncaEntriesCount = updatedEntriesCount;
    return {
      isThereNewDataToProcessFromExcel,
      newOrUpdatedExcelMissionsCount: newOrUpdatedExcelMissions.length,
      newJooncaEntriesCount,
      updatedJooncaEntriesCount
    };
  }

  /** Processing performed Carrefour missions in Joonca that were not updated in Excel yet and still have no timesheet  */
  const carrefourOrderForms = await fetchOrderForms({
    filter: {'data.mission.isCarrefourMission': true, isClosed: false}
  });
  const carrefourOrderFormsWithoutTimesheet = carrefourOrderForms.filter((mission) => !mission.timesheet);
  logger.info(
    `There are ${carrefourOrderFormsWithoutTimesheet.length} carrefour missions that have orderForms but no timesheet. Checking if some are already performed...`
  );

  if (carrefourOrderFormsWithoutTimesheet.length > 0) {
    logger.info(
      `Checking if ${carrefourOrderFormsWithoutTimesheet.length} carrefour missions without timesheets are already performed...`
    );
    for (const orderForm of carrefourOrderForms) {
      const enrollments = await fetchEnrollments({filter: {orderForm: orderForm._id}, population: {mission: 1}});
      if (enrollments.length > 1) {
        throw new Error('Found multiple enrollments linked to the same OrderForm!');
      }
      const jooncaEnrollment = enrollments[0];
      const jooncaMission = jooncaEnrollment.mission as Mission;
      const isMissionFinished = checkIfMissionIsFinished(jooncaMission);
      if (isMissionFinished) {
        logger.info(`Creating timesheet for past mission with _sid: ${jooncaMission._sid}`);
        await createJooncaTimesheet(jooncaEnrollment, jooncaMission);
        updatedJooncaEntriesCount++;
      }
    }
  }

  return {
    isThereNewDataToProcessFromExcel,
    newOrUpdatedExcelMissionsCount: newOrUpdatedExcelMissions.length,
    newJooncaEntriesCount,
    updatedJooncaEntriesCount
  };
};

const getLatestVersionDateInDB = async (): Promise<Date | undefined> => {
  const queryParams = {filter: {isCarrefourMission: true}, sort: {'missionCustomerData.versionDate': -1}, limit: 10};
  const latestMissionVersionData = (await fetchMissions(queryParams)) as Mission[] | undefined;
  return (
    latestMissionVersionData?.[0]?.missionCustomerData?.versionDate &&
    new Date(latestMissionVersionData[0].missionCustomerData.versionDate)
  );
};
