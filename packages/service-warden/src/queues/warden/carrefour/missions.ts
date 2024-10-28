import {Mission, MissionDateSlot, Organization} from '@joonca/typings';
import {createMission, updateMission} from 'src/api/joonca';
import {CARREFOUR_MISSION_DEFAULT_HOURS_DURATION} from 'src/config/carrefour';
import {WriteableUpdateQuery} from '@mongozest/core';
import assert from 'assert';
import {ExcelMission, ValidCarrefourMissionStatus} from './types';
import {addHours, asDate, convertToParisTime, padTimeWithZero} from 'src/utils';
import logger from 'src/utils/logger';

export const createJooncaMission = async (
  monMartinOrg: Organization,
  excelMission: ExcelMission,
  salary: number
): Promise<Partial<Mission>> => {
  const CREATE_CARREFOUR_MISSION_BODY = await prepareMissionData(monMartinOrg, excelMission, salary);
  return await createMission(CREATE_CARREFOUR_MISSION_BODY);
};

export const updateJooncaMission = async (
  excelMission: ExcelMission,
  jooncaMission: Mission,
  options: {isWorkerReplaced: boolean; newSalary?: number}
) => {
  assert(jooncaMission._sid, 'jooncaMission_sid is undefined!');
  const jooncaMissionUpdate = setMissionUpdateQuery(excelMission, jooncaMission, {
    isWorkerReplaced: options.isWorkerReplaced,
    newSalary: options.newSalary
  });
  return await updateMission(jooncaMission._sid!, jooncaMissionUpdate);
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
    missionCustomerData: {sessionNumber: excelMission.Session, versionDate: new Date(excelMission.VersionDate)},
    nomenclature: 'C3'
  };
};

const constructDateSlots = (excelMission: ExcelMission): MissionDateSlot[] => {
  const {Debut, Fin, 'Heure debut': excelStartTime} = excelMission;
  //@TODO replace with the actual startHour that should be in the next version of the Excel file
  const paddedExcelStartTime = padTimeWithZero(excelStartTime);
  const startTime = asDate(`1970-01-01T${paddedExcelStartTime}:00.000Z`);

  const defaultEndTime = addHours(startTime, CARREFOUR_MISSION_DEFAULT_HOURS_DURATION);
  const result: MissionDateSlot[] = [
    {
      startDate: convertToParisTime(Debut),
      startTime: startTime,
      endDate: convertToParisTime(Fin),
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

export const getMissionStatus = (excelMission: ExcelMission): Required<Mission['status']> => {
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

const setMissionUpdateQuery = (
  excelMission: ExcelMission,
  jooncaMission: Mission,
  options: {isWorkerReplaced: boolean; newSalary?: number}
): WriteableUpdateQuery<Mission> => {
  assert(!jooncaMission.isClosed, 'Mission must not be closed!');
  const update: WriteableUpdateQuery<Mission> = {$set: {}};

  //Process status update
  if (getMissionStatus(excelMission) !== jooncaMission.status) {
    update.$set!.status = getMissionStatus(excelMission);
  }
  //Process location update
  if (excelMission.Lieu !== jooncaMission.locationApproximateDetails) {
    update.$set!.locationApproximateDetails = excelMission.Lieu ?? 'Se référer à la convocation';
    update.$set!.internalTitle = constructInternalTitle(excelMission);
  }
  //Process position update
  if (excelMission.Libellé !== jooncaMission.positionDetails) {
    update.$set!.positionDetails = excelMission.Libellé;
    update.$set!.internalDetails = excelMission.Libellé;
    update.$set!.publicDetails = excelMission.Libellé;
  }

  //Process date update
  const jooncaMissionDateSlot = jooncaMission.dateSlots[0];
  const excelMissionDateSlot = constructDateSlots(excelMission)[0];
  if (areJooncaAndExcelMissionDateSlotsDifferent(jooncaMissionDateSlot, excelMissionDateSlot)) {
    logger.debug(
      `Updating dateSlots from ${JSON.stringify(jooncaMissionDateSlot)} to ${JSON.stringify(excelMissionDateSlot)}`
    );
    update.$set!.dateSlots = [excelMissionDateSlot];
  }

  //Process salary update
  if (options.isWorkerReplaced) {
    update.$set!.salary = options.newSalary;
  }

  //Update versionDate
  update.$set!['missionCustomerData.versionDate'] = new Date(excelMission.VersionDate);

  return update;
};

const areJooncaAndExcelMissionDateSlotsDifferent = (
  jooncaDateSlot: MissionDateSlot,
  excelDateSlot: MissionDateSlot
) => {
  if (jooncaDateSlot.startDate !== excelDateSlot.startDate) {
    return true;
  }
  if (jooncaDateSlot.startTime !== excelDateSlot.startTime) {
    return true;
  }
  return false;
};

export const checkIfMissionIsFinished = (mission: Mission) => {
  //Uncomment the line below to simulate a finished mission
  // return new Date(mission.endsAt) < moveDate(mission.endsAt, 1);
  return new Date(mission.endsAt) < new Date();
};

const validMissionStatusTransitions: {[key in ValidCarrefourMissionStatus]: ValidCarrefourMissionStatus[]} = {
  draft: ['draft', 'published', 'scheduled'],
  published: ['published', 'scheduled', 'cancelled'],
  scheduled: ['scheduled', 'cancelled', 'ended'],
  cancelled: ['cancelled'],
  ended: ['ended']
};

export const canMissionStatusTransition = (
  currentStatus: ValidCarrefourMissionStatus,
  nextStatus: ValidCarrefourMissionStatus
): boolean => {
  return validMissionStatusTransitions[currentStatus].includes(nextStatus);
};
