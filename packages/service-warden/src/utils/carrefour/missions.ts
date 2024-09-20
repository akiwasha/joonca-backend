import * as fs from 'fs';
import {join} from 'path';
import {createMission, fetchMissions, getMonMartinOrg} from 'src/api/joonca';
import {ExcelMission} from './excelMissions';
import {Mission, MissionDateSlot, Organization} from '@joonca/typings';
import {asDate, convertToParisTime} from '../date';
import {extractWorkersDataFromExcelFile} from './excelWorkers';
import {LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';

export const processExcelMissions = async (excelMissions: ExcelMission[]) => {
  //-------------@TODO comment the following line-------------
  fs.writeFileSync(join(__dirname, 'excelMissions.json'), JSON.stringify(excelMissions, null, 2));

  const monMartinOrg = await getMonMartinOrg();
  if (!monMartinOrg) {
    throw new Error('Could not get monMartinOrg!');
  }
  const excelWorkersData = await extractWorkersDataFromExcelFile(LOCAL_CARREFOUR_FILE_PATH);

  if (!excelWorkersData) {
    throw new Error('Could not get workers data from Excel!');
  }

  const {workers: excelWorkers} = excelWorkersData;
  //-------------@TODO comment the following line-------------
  fs.writeFileSync(join(__dirname, 'excelWorkers.json'), JSON.stringify(excelWorkers, null, 2));

  const jooncaDataFixtureArray = [];

  for (const mission of excelMissions) {
    try {
      // -Check if the mission is already saved in the DB (by checking the sessionNumber)
      const filteredMissions = await fetchMissions({filter: {'missionCustomerData.sessionNumber': mission.Session}});

      // ---IF it is not already saved, create a new mission record
      if (!filteredMissions || filteredMissions.length === 0) {
        const CREATE_CARREFOUR_MISSION_BODY = prepareMissionData(monMartinOrg, mission);
        jooncaDataFixtureArray.push(CREATE_CARREFOUR_MISSION_BODY);
        // fs.appendFileSync(join(__dirname, 'jooncaData.json'), JSON.stringify(CREATE_CARREFOUR_MISSION_BODY, null, 2));
        // await createMission(CREATE_CARREFOUR_MISSION_BODY);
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

  //-------------@TODO comment the following line-------------
  fs.writeFileSync(join(__dirname, 'jooncaMissions.json'), JSON.stringify(jooncaDataFixtureArray, null, 2));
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

const checkIfIsJooncaWorker = (fullName: string) => {};
