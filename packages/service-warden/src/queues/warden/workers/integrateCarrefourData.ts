import {Mission} from '@joonca/typings';
import {fetchMissions} from 'src/api/joonca';
import {connectToMicrosoftGraphAndDownloadExcelFile} from 'src/api/microsoft/services';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import {extractMissionsDataFromExcelFile, processExcelMissions} from 'src/utils';

export const integrateCarrefourData = async () => {
  // ---------@TODO UNCOMMENT THE LINE BELOW-------------
  // await connectToMicrosoftGraphAndDownloadExcelFile();

  const excelMissionsData = await extractMissionsDataFromExcelFile(LOCAL_CARREFOUR_FILE_PATH);
  if (!excelMissionsData) {
    throw new Error('Could not retrieve data from the Carrefour Excel File');
  }
  const {missions: excelMissions, latestVersionDate: latestVersionDateInExcel} = excelMissionsData;
  const isThereNewDataToProcess = await checkIfThereIsNewDataToProcess(latestVersionDateInExcel);
  if (isThereNewDataToProcess) {
    //-------@TODO REMOVE THE SLICE !!!-------
    const newEntries = excelMissions.slice(0, 5);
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
