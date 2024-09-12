import * as fs from 'fs';
import * as xlsx from 'xlsx';
import {createMission, fetchMissions, fetchOrganizations, getMonMartinOrg, updateMission} from 'src/api/joonca';
import {DateLike, Mission, MissionDateSlot, Organization} from '@joonca/typings';
import {asDate, convertToParisTime} from 'src/utils';

const CARREFOUR_FILE_FOLDER = 'packages/service-warden/src/fixtures/';
const CARREFOUR_FILENAME = 'Suivi_Carrefour.xlsm';
const CARREFOUR_FILE_PATH = CARREFOUR_FILE_FOLDER + CARREFOUR_FILENAME;

type ExcelMission = {
  VersionDate: DateLike;
  Session: string;
  'Etat Session': 'Annulée' | 'Clôturée' | 'Confirmée' | 'Convoquée' | 'Facturée' | 'Prescripteur validé';
  Libellé: string;
  Debut: Date;
  Lieu: string;
  Animateur: string;
};

export const integrateCarrefourData = async () => {
  const excelMissionsData = await extractDataFromExcel();
  if (!excelMissionsData) {
    throw new Error('Could not retrieve data from the Carrefour Excel File');
  }
  const {missions: excelMissions, latestVersionDate: latestVersionDateInExcel} = excelMissionsData;
  const isThereNewDataToProcess = await checkIfThereIsNewDataToProcess(latestVersionDateInExcel);
  if (isThereNewDataToProcess) {
    //-------@TODO REMOVE THE SLICE !!!-------
    const newEntries = excelMissions.slice(0, 3);
    await processExcelMissions(newEntries);
    return {isThereNewDataToProcess, newEntries: newEntries.length};
  }
  return {isThereNewDataToProcess};
};

const getLatestVersionDateInDB = async (): Promise<Date | undefined> => {
  const queryParams = {filter: {isCarrefourMission: true}, sort: {'missionCustomerData.versionDate': -1}, limit: 10};
  const latestMissionVersionData = (await fetchMissions(queryParams)) as Mission[] | undefined;
  return (
    latestMissionVersionData?.[0]?.missionCustomerData?.versionDate &&
    new Date(latestMissionVersionData[0].missionCustomerData.versionDate)
  );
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

const extractDataFromExcel = async (): Promise<{missions: ExcelMission[]; latestVersionDate: Date} | undefined> => {
  try {
    if (!fs.existsSync(CARREFOUR_FILE_PATH)) {
      throw new Error(`Could not find file ${CARREFOUR_FILE_PATH}`);
    }

    const workbook = xlsx.readFile(CARREFOUR_FILE_PATH, {cellDates: false, cellText: true});
    // const workbook = xlsx.readFile(CARREFOUR_FILE_PATH, {sheetRows: 14, cellDates: true});
    const sheet = workbook.Sheets['Source'];

    // Convertir le sheet en JSON
    const jsonData = xlsx.utils.sheet_to_json<string[]>(sheet, {
      header: 1,
      range: 13, // Commence à la ligne 14 (index 13)
      raw: false
    });
    const rawMissionsData: ExcelMission[] = jsonData
      .map((row) => {
        const debutDate = new Date(row[5]);
        const filterCondition = debutDate > new Date('2024-07-01');

        if (filterCondition) {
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

    const mostRecentVersionDateString = rawMissionsData.reduce((max, currentItem) => {
      const maxDate = new Date(max.VersionDate);
      const currentDate = new Date(currentItem.VersionDate);

      return maxDate > currentDate ? max : currentItem;
    }).VersionDate;

    return {missions: rawMissionsData, latestVersionDate: new Date(mostRecentVersionDateString)};
  } catch (e) {
    throw new Error(`extractDataFromExcel function failed! ${e}`);
  }
};

const processExcelMissions = async (excelMissions: ExcelMission[]) => {
  //@TODO comment the following line
  // fs.unlinkSync(join(__dirname, 'jooncaData.json'));
  // fs.writeFileSync(join(__dirname, 'excelData.json'), JSON.stringify(excelMissions, null, 2));

  const monMartinOrg = await getMonMartinOrg();
  if (!monMartinOrg) {
    throw new Error('Could not get monMartinOrg!');
  }

  for (const mission of excelMissions) {
    try {
      // -Check if the mission is already saved in the DB (by checking the sessionNumber)
      const filteredMissions = await fetchMissions({filter: {'missionCustomerData.sessionNumber': mission.Session}});

      // ---IF it is not already saved, create a new mission record
      if (!filteredMissions || filteredMissions.length === 0) {
        const CREATE_CARREFOUR_MISSION_BODY = prepareMissionData(monMartinOrg, mission);
        // fs.appendFileSync(join(__dirname, 'jooncaData.json'), JSON.stringify(CREATE_CARREFOUR_MISSION_BODY, null, 2));
        await createMission(CREATE_CARREFOUR_MISSION_BODY);
      }

      if (filteredMissions.length > 1) {
        throw new Error('Found multiple missions with the same sessionNumber!');
      }
      // ---IF it is already saved, compare the versionDate saved in both the DB and the Excel,
      // ---- then only update the record if the versionDate in the DB is older than the versionDate of the Excel
      // ---- await updateMission(missionId, {$set: {status: 'elapsed'}});
      // ----checkMissionSalary()
    } catch (error) {
      console.error('Error saving document:', mission, error);
    }
  }
};

const COMMON_CARREFOUR_MISSION_DATA: Partial<Mission> = {
  headCount: 1,
  visibility: 'private',
  customPosition: 'Formateur',
  isCustomPosition: true,
  salaryType: 'flat',
  placeDetails:
    "Les modalités d'accès au lieu de la mission figurent sur la convocation qui vous est envoyée par email.",
  isLocationApproximate: true,
  languageLevels: {fr: 'C1'},
  isCarrefourMission: true,
  hasMissionCustomerData: true
};
const prepareMissionData = (organization: Organization, excelMission: ExcelMission): Partial<Mission> => {
  const {_id: organizationId, contactEmail: organizationContactEmail} = organization;
  return {
    ...COMMON_CARREFOUR_MISSION_DATA,
    positionDetails: excelMission.Libellé,
    // salary: getMissionSalary(),
    dateSlots: constructDateSlots(excelMission),
    locationApproximateDetails: excelMission.Lieu ?? 'Se référer à la convocation',
    organization: organizationId,
    internalTitle: constructInternalTitle(excelMission),
    internalReference: constructInternalReference(excelMission),
    internalDetails: excelMission.Libellé,
    publicDetails: excelMission.Libellé,
    salary: getMissionSalary(excelMission),
    supportEmail: organizationContactEmail,
    status: getMissionStatus(excelMission),
    missionCustomerData: {sessionNumber: excelMission.Session, versionDate: new Date(excelMission.VersionDate)}
  };
};

const constructDateSlots = (excelMission: ExcelMission): MissionDateSlot[] => {
  const {Debut} = excelMission;
  const defaultStartTime = asDate('1970-01-01T08:30:00.000Z');
  const defaultEndTime = asDate('1970-01-01T15:30:00.000Z');
  const result: MissionDateSlot[] = [
    {
      startDate: convertToParisTime(Debut),
      startTime: defaultStartTime,
      endDate: convertToParisTime(Debut),
      endTime: defaultEndTime
    }
    // {
    //   startDate: truncateDateTime(Debut.toISOString()),
    //   startTime: defaultStartTime,
    //   endDate: truncateDateTime(Debut.toISOString()),
    //   endTime: defaultEndTime
    // }
  ];
  return result;
};

const getMissionStatus = (excelMission: ExcelMission): Required<Mission['status']> => {
  const {'Etat Session': sessionStatus} = excelMission;
  switch (sessionStatus) {
    case 'Annulée':
      return 'cancelled';
    case 'Clôturée':
      return 'ended';
    case 'Confirmée':
      return 'published';
    case 'Convoquée':
      return 'scheduled';
    case 'Facturée':
      return 'ended';
    case 'Prescripteur validé':
      return 'draft';
    default:
      console.error(`Encountered unknown session status: ${sessionStatus}`);
      return 'draft';
  }
};

const constructInternalTitle = (excelMission: ExcelMission): string => {
  const {Libellé, Lieu} = excelMission;
  // Step 1: Check if the input contains "Formation aux manutentions manuelles"
  if (Libellé.includes('Formation aux manutentions manuelles')) {
    // Original transformation logic for "Formation aux manutentions manuelles"
    let output = Libellé.replace('Formation aux manutentions manuelles', 'FAMM');

    // Handle the specific case of "pour les" (employees, managers, etc.)
    output = output.replace('pour les ', '');

    // Clean up any spacing issues (like before parentheses or after dashes)
    output = output
      .replace(/\s*-\s*/g, ' - ') // Normalize dashes
      .replace(/\s*\(\s*/g, ' (') // Normalize spaces before parentheses
      .replace(/\s*\)/g, ')'); // Normalize spaces after parentheses

    return `${output} ${Lieu}`;
  } else {
    // Step 2: Handle other cases, create acronym for the first part and keep the rest intact
    // Split at the first " - " to separate the part before and after the dash
    let parts = Libellé.split(' - ', 2);

    // Step 3: Apply acronym logic to the first part only
    let acronym = parts[0]
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase())
      .join('');

    // Step 4: If there's a second part (e.g., "J1"), concatenate it back
    const transformedLibellé = parts.length > 1 ? `${acronym} - ${parts[1]}` : acronym;
    return `${transformedLibellé} ${Lieu}`;
  }
};

const constructInternalReference = (excelMission: ExcelMission) => {
  const {Session: sessionNumber} = excelMission;
  return `CRFR - ${sessionNumber}`;
};

const getMissionSalary = (excelMission: ExcelMission) => {
  const {Animateur} = excelMission;
  // - Check if the worker is registered in Joonca
  // Le fichier Excel doit être mis à jour par Philippe pour comporter une colonne _sid dans le tableau des experts
  // Il suffira juste de vérifier qu'il y a un _sid à côté du nom de l'animateur
  const workerIsRegisteredInJoonca = true;
  if (workerIsRegisteredInJoonca) {
    // Replace with an actual check on the salary's table
    return 550;
  }
  // ---IF worker is not registered, create the mission with a salary equal to 0
  // envoyer aussi un email à PLV pour qu'il vérifie à nouveau que la personne ne s'est pas enregistrée dans Joonca, peut etre que PLV a oublié d'indiquer le _SID dans le fichier Excel
  return 0;
};
