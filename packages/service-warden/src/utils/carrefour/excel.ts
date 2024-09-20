import {DateLike} from '@joonca/typings';
import * as fs from 'fs';
import * as xlsx from 'xlsx';

export type ExcelMission = {
  VersionDate: DateLike;
  Session: string;
  'Etat Session': 'Annulée' | 'Clôturée' | 'Confirmée' | 'Convoquée' | 'Facturée' | 'Prescripteur validé';
  Libellé: string;
  Debut: Date;
  Lieu: string;
  Animateur: string;
};

export const extractDataFromExcelFile = async (
  filePath: string
): Promise<{missions: ExcelMission[]; latestVersionDate: Date} | undefined> => {
  if (!filePath) {
    throw new Error('filePath must not be empty!');
  }
  try {
    const jsonData = parseExcelFile(filePath, {header: 1, range: 13});
    const rawMissionsData = mapJsonToMissionObjects(jsonData);
    const mostRecentVersionDate = getLatestVersionDate(rawMissionsData);

    return {missions: rawMissionsData, latestVersionDate: mostRecentVersionDate};
  } catch (e) {
    throw new Error(`extractDataFromExcelFile function failed! ${e}`);
  }
};

const parseExcelFile = (filePath: string, options = {header: 1, range: 1}) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Could not find file at ${filePath}`);
  }

  const workbook = xlsx.readFile(filePath, {cellDates: false, cellText: true});
  const sheet = workbook.Sheets['Source'];

  return xlsx.utils.sheet_to_json<string[]>(sheet, {header: options.header, range: options.range, raw: false});
};

const mapJsonToMissionObjects = (data: string[][]): ExcelMission[] => {
  return data
    .map((row) => {
      const debutDate = new Date(row[5]);

      if (debutDate > new Date('2024-07-01')) {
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
