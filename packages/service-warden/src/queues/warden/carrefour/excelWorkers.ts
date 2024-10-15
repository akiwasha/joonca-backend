import {LOCAL_CARREFOUR_FILE_PATH, LOCAL_CARREFOUR_WORKERS_JSON_FILE_PATH} from 'src/config/carrefour';
import {parseExcelFile, readJSON, writeJSON} from 'src/utils';

const CARREFOUR_EXCEL_WORKERS_SHEETNAME = 'Settings';

type ExcelWorker = {
  'Nom Expert': string;
  'Email Expert': string;
  'SID Joonca': string;
};

export const processExcelMissionsWorkers = async () => {
  // The local excel file is supposed to be previously downloaded thanks to the connectToMicrosoftGraphAndDownloadExcelFile() function
  const excelWorkersData = await extractWorkersDataFromExcelFile(LOCAL_CARREFOUR_FILE_PATH);

  if (!excelWorkersData) {
    throw new Error('Could not get workers data from Excel!');
  }

  saveExcelWorkersDataAsLocalJSON(excelWorkersData);
};

const extractWorkersDataFromExcelFile = async (filePath: string): Promise<{workers: ExcelWorker[]} | undefined> => {
  if (!filePath) {
    throw new Error('filePath must not be empty!');
  }
  try {
    const workersJsonData = parseExcelFile(filePath, {
      range: 2,
      header: 1,
      sheetName: CARREFOUR_EXCEL_WORKERS_SHEETNAME
    });
    const rawWorkersData = mapJsonToWorkerObjects(workersJsonData);
    return {workers: rawWorkersData};
  } catch (e) {
    throw new Error(`extractWorkersDataFromExcelFile function failed! ${e}`);
  }
};

const mapJsonToWorkerObjects = (data: string[][]): ExcelWorker[] => {
  //@ts-ignore
  return data
    .map((row) => {
      return row[8]
        ? {
            'Nom Expert': row[8],
            'Email Expert': row[9],
            'SID Joonca': row[10]
          }
        : null;
    })
    .filter(Boolean);
};

//This function's parameter is the worker's ("Animateur") name in the "Source" tab of the Excel file
//It shall look for further worker's details (email,sid that may be manually typed) from the "Settings" tab
//That was previously exported as JSON as a local file
export const getWorkerDetailsFromCarrefourFile = async (workerFullName: string) => {
  const excelWorkers = (await readJSON(LOCAL_CARREFOUR_WORKERS_JSON_FILE_PATH)) as ExcelWorker[];
  const excelWorker = excelWorkers.find(
    (worker) => worker['Nom Expert'].toLowerCase() === workerFullName.toLowerCase()
  );
  return excelWorker;
};

const saveExcelWorkersDataAsLocalJSON = (excelWorkersData: {workers: ExcelWorker[]}) => {
  const {workers: excelWorkers} = excelWorkersData;
  writeJSON(excelWorkers, LOCAL_CARREFOUR_WORKERS_JSON_FILE_PATH);
};
