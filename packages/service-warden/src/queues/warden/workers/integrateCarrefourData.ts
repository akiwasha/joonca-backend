import {Mission} from '@joonca/typings';
import {fetchMissions} from 'src/api/joonca';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import logger from 'src/utils/logger';
import {
  ExcelMission,
  extractMissionsDataFromExcelFile,
  processExcelMissions,
  processPastMissionsWithoutTimesheets,
  ProcessResult
} from '../carrefour';
import {isSecondDateOlder} from 'src/utils';
import {connectToMicrosoftGraphAndDownloadExcelFile} from 'src/api/microsoft/services';

export const integrateCarrefourData = async () => {
  await connectToMicrosoftGraphAndDownloadExcelFile();

  const processResult: ProcessResult = {
    createdMissionsCount: 0,
    createdApplicationsCount: 0,
    createdEnrollmentsCount: 0,
    createdOrderFormsCount: 0,
    createdTimesheetsCount: 0,
    createdInvoicesCount: 0,
    updatedMissionsCount: 0,
    updatedApplicationsCount: 0,
    updatedEnrollmentsCount: 0,
    updatedOrderFormsCount: 0,
    updatedTimesheetsCount: 0,
    updatedInvoicesCount: 0,
    replacedWorkersCount: 0
  };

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

  if (isThereNewDataToProcessFromExcel) {
    newOrUpdatedExcelMissions = excelMissions;
    if (latestVersionDateInDB) {
      newOrUpdatedExcelMissions = excelMissions.filter(
        (mission) => new Date(mission.VersionDate) > latestVersionDateInDB
      );
    }
    await processExcelMissions(newOrUpdatedExcelMissions, processResult);
    return displayAndReturnProcessResult(isThereNewDataToProcessFromExcel, newOrUpdatedExcelMissions, processResult);
  }

  /** Processing past Carrefour missions in Joonca that were not updated in Excel yet and still have no timesheet
   -> worker will get the timesheet faster (thus the invoice also) than if we wait for the excel to be updated */
  await processPastMissionsWithoutTimesheets(processResult);

  return displayAndReturnProcessResult(isThereNewDataToProcessFromExcel, newOrUpdatedExcelMissions, processResult);
};

const getLatestVersionDateInDB = async (): Promise<Date | undefined> => {
  const queryParams = {filter: {isCarrefourMission: true}, sort: {'missionCustomerData.versionDate': -1}, limit: 10};
  const latestMissionVersionData = (await fetchMissions(queryParams)) as Mission[] | undefined;
  return (
    latestMissionVersionData?.[0]?.missionCustomerData?.versionDate &&
    new Date(latestMissionVersionData[0].missionCustomerData.versionDate)
  );
};

const displayAndReturnProcessResult = (
  isThereNewDataToProcessFromExcel: boolean,
  newOrUpdatedExcelMissions: ExcelMission[],
  processResult: ProcessResult
) => {
  if (isThereNewDataToProcessFromExcel) {
    logger.info(`RESULT: New data has been processed from the Excel file!`);
  } else {
    logger.info(`RESULT: No new data was processed from the Excel file.`);
  }

  const finalResult: Partial<ProcessResult> = {};
  for (const key in processResult) {
    if (processResult[key as keyof ProcessResult] > 0) {
      finalResult[key as keyof ProcessResult] = processResult[key as keyof ProcessResult];
    }
  }

  logger.info(
    `RESULT: newOrUpdatedExcelMissionsCount: ${newOrUpdatedExcelMissions.length}, processResult: ${JSON.stringify(
      finalResult
    )}`
  );
  return {
    isThereNewDataToProcessFromExcel,
    newOrUpdatedExcelMissionsCount: newOrUpdatedExcelMissions.length,
    finalResult
  };
};
