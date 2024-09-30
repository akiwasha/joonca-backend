import {Mission, MissionDateSlot, Organization} from '@joonca/typings';
import * as fs from 'fs';
import {join} from 'path';
import {createMission, fetchMissions, getMonMartinOrg} from 'src/api/joonca';
import {CARREFOUR_MISSION_DEFAULT_HOURS_DURATION, LOCAL_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import {addHours, asDate, convertToParisTime} from '../date';
import {ExcelMission} from './excelMissions';
import {extractWorkersDataFromExcelFile, saveExcelWorkersDataAsLocalJSON} from './excelWorkers';
import {getCarrefourMissionSalaryFromWorker} from './workers';
import logger from '../logger';
import {createJooncaApplication} from './applications';
import assert from 'assert';
import {createJooncaEnrollment} from './enrollments';

export const processExcelMissions = async (excelMissions: ExcelMission[]) => {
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

      // ---IF it is not already saved, create a new mission record
      if (savedMissionsWithSessionNumber.length === 0) {
        const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(excelMission);
        const jooncaMissionData = await createJooncaMission(monMartinOrg, excelMission, salary);
        jooncaMissionsDataFixtureArray.push(jooncaMissionData);
        if (!workerId) {
          logger.info(
            `Created mission with sessionNumber ${excelMission.Session} without related application or enrollment as no worker was set.`
          );
        }

        if (workerId && userId) {
          const jooncaApplicationData = await createJooncaApplication(jooncaMissionData, workerId, userId);
          jooncaApplicationsDataFixtureArray.push(jooncaApplicationData);

          assert(jooncaApplicationData.status);
          // @NOTE: Joonca won't generate orderForm from enrollment if mission has been cancelled
          const shouldCreateEnrollment = ['cancelled', 'accepted', 'confirmed'].includes(jooncaApplicationData.status);
          if (shouldCreateEnrollment) {
            const jooncaEnrollmentData = await createJooncaEnrollment(jooncaApplicationData, workerId, userId);
            jooncaEnrollmentsDataFixtureArray.push(jooncaEnrollmentData);
          }
        }
      }

      if (savedMissionsWithSessionNumber.length > 1) {
        throw new Error('Found multiple missions with the same sessionNumber!');
      }
      // ---IF it is already saved, compare the versionDate saved in both the DB and the Excel,
      // ---- then only update the record if the versionDate in the DB is older than the versionDate of the Excel
      // ---- await updateMission(missionId, {$set: {status: 'elapsed'}});
      // ----checkMissionSalary()
    } catch (error) {
      console.error('Error saving document:', excelMission, error);
    }
  }

  //-------------@TODO comment the following line-------------
  fs.writeFileSync(join(__dirname, 'jooncaMissions.json'), JSON.stringify(jooncaMissionsDataFixtureArray, null, 2));
  //-------------@TODO comment the following line-------------
  fs.writeFileSync(
    join(__dirname, 'jooncaApplications.json'),
    JSON.stringify(jooncaApplicationsDataFixtureArray, null, 2)
  );
  fs.writeFileSync(
    join(__dirname, 'jooncaEnrollments.json'),
    JSON.stringify(jooncaEnrollmentsDataFixtureArray, null, 2)
  );
};

const createJooncaMission = async (
  monMartinOrg: Organization,
  mission: ExcelMission,
  salary: number
): Promise<Partial<Mission>> => {
  const CREATE_CARREFOUR_MISSION_BODY = await prepareMissionData(monMartinOrg, mission, salary);
  const jooncaMission = await createMission(CREATE_CARREFOUR_MISSION_BODY);
  return jooncaMission;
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
const prepareMissionData = async (
  organization: Organization,
  excelMission: ExcelMission,
  salary: number
): Promise<Partial<Mission>> => {
  const {_id: organizationId, contactEmail: organizationContactEmail} = organization;
  return {
    ...COMMON_CARREFOUR_MISSION_DATA,
    positionDetails: excelMission.Libellé,
    dateSlots: constructDateSlots(excelMission),
    locationApproximateDetails: excelMission.Lieu ?? 'Se référer à la convocation',
    organization: organizationId,
    internalTitle: constructInternalTitle(excelMission),
    internalReference: constructInternalReference(excelMission),
    internalDetails: excelMission.Libellé,
    publicDetails: excelMission.Libellé,
    salary,
    supportEmail: organizationContactEmail,
    status: getMissionStatus(excelMission),
    missionCustomerData: {sessionNumber: excelMission.Session, versionDate: new Date(excelMission.VersionDate)}
  };
};

const constructDateSlots = (excelMission: ExcelMission): MissionDateSlot[] => {
  const {Debut} = excelMission;
  //@TODO replace with the actual startHour that should be in the next version of the Excel file
  const defaultStartTime = asDate('1970-01-01T08:30:00.000Z');
  const defaultEndTime = addHours(defaultStartTime, CARREFOUR_MISSION_DEFAULT_HOURS_DURATION);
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
