import {DateLike} from '@joonca/typings';
import {parseExcelFile} from '../excel';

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
