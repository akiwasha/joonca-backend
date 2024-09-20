import {parseExcelFile} from '../excel';

const CARREFOUR_EXCEL_WORKERS_SHEETNAME = 'Settings';

type ExcelWorker = {
  'Nom Expert': string;
  'Email Expert': string;
};

export const extractWorkersDataFromExcelFile = async (
  filePath: string
): Promise<{workers: ExcelWorker[]} | undefined> => {
  if (!filePath) {
    throw new Error('filePath must not be empty!');
  }
  try {
    const workersJsonData = parseExcelFile(filePath, {
      range: 2,
      header: 1,
      sheetName: CARREFOUR_EXCEL_WORKERS_SHEETNAME
    });
    // console.log({workersJsonData});
    const rawWorkersData = mapJsonToWorkerObjects(workersJsonData);
    console.log({rawWorkersData});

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
            'Email Expert': row[9]
          }
        : null;
    })
    .filter(Boolean);
};
