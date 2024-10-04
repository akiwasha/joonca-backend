import {Mission, ObjectId, Worker} from '@joonca/typings';
import {
  fetchApplications,
  fetchEnrollments,
  fetchMonMartinFavouredWorkers,
  fetchUsers,
  getWorker,
  updateApplication,
  updateEnrollment,
  updateMission
} from 'src/api/joonca';
import {getWorkerDetailsFromCarrefourFile} from './excelWorkers';
import {CARREFOUR_MISSION_SALARY_GRID_BY_ROLE} from 'src/config/carrefour';
import assert from 'assert';
import logger from '../logger';
import {setMissionUpdateQuery} from './missions';
import {ExcelMission} from './excelMissions';
import {createJooncaApplication} from './applications';
import {createJooncaEnrollment} from './enrollments';
import {handleOrderFormAndTimesheetCreation} from './timesheets';

// Returns the worker's data if already registered in Joonca
export const searchJooncaWorker = async (workerFullName: string): Promise<Worker | undefined> => {
  const excelWorker = await getWorkerDetailsFromCarrefourFile(workerFullName);

  if (!excelWorker) {
    logger.error(
      `Worker ${workerFullName} was not found in the Excel 'Source' Tab. Searching for worker's data in Joonca directly...`
    );
    return await getFavouredJooncaWorkerByFullName(workerFullName);
  }

  if (excelWorker?._sid) {
    const worker = await getWorker(excelWorker._sid, {population: {user: 1}});
    return worker;
  }

  if (excelWorker?.['Email Expert']) {
    const searchUserByEmail = await fetchUsers({filter: {email: excelWorker['Email Expert']}, population: {worker: 1}});
    if (searchUserByEmail && searchUserByEmail.length > 1) {
      throw new Error('getJooncaWorker found multiple users registered with the same email!');
    }
    if (searchUserByEmail.length === 0) {
      return;
    }
    return searchUserByEmail[0].worker as Worker;
  }

  if (excelWorker?.['Nom Expert']) {
    return await getFavouredJooncaWorkerByFullName(excelWorker['Nom Expert']);
  }
};

const getFavouredJooncaWorkerByFullName = async (fullName: string): Promise<Worker | undefined> => {
  const splittedFullName = fullName.split(' ');
  const lastName = splittedFullName[0].charAt(0).toUpperCase() + splittedFullName[0].slice(1).toLowerCase();
  const firstName = splittedFullName[1].charAt(0).toUpperCase() + splittedFullName[1].slice(1).toLowerCase();
  const usersSearchedByFullname = await fetchUsers({filter: {firstName, lastName}, population: {worker: 1}});
  const favouredMonMartinWorkers = await fetchMonMartinFavouredWorkers();
  const favouredMonMartinWorkersId = favouredMonMartinWorkers.map((worker) => worker._id);
  const favouredUsers = usersSearchedByFullname.filter((user) =>
    favouredMonMartinWorkersId.includes((user?.worker as Worker)?._id)
  );

  if (!favouredUsers || favouredUsers.length === 0) {
    return;
  }

  if (favouredUsers && favouredUsers.length > 1) {
    throw new Error(
      'getFavouredJooncaWorkerByFullName found multiple users registered with the same firstName and lastName and favoured by monMartin!'
    );
  }
  return favouredUsers[0].worker as Worker;
};

export const getCarrefourMissionSalaryFromWorker = async (
  jooncaWorker: Worker
): Promise<{workerId?: ObjectId; userId?: ObjectId; salary: number}> => {
  // If no correct workplaceRole was found, we set the salary to 0 and the value should be updated
  // later once the worker has been set a correct workplaceRole
  const salary = matchCarrefourMissionSalaryWithWorkplaceRole(jooncaWorker) ?? 0;
  if (!salary) {
    logger.error(`Could not find salary of worker ${jooncaWorker._sid} for Carrefour mission`);
  }
  return {salary, workerId: jooncaWorker._id, userId: jooncaWorker.user as ObjectId};
};

export const matchCarrefourMissionSalaryWithWorkplaceRole = (worker: Worker) => {
  assert(worker, 'Worker must not be undefined!');
  if (!worker.workplaceRoles) {
    logger.error(`No workplaceRoles found for worker ${worker._sid}!`);
    return;
  }
  const carrefourWorkplaceRole = worker.workplaceRoles.find((item) => item.name.includes('Carrefour'));
  if (!carrefourWorkplaceRole) {
    logger.error(
      `No workplaceRole related to Carrefour found for worker ${worker._sid}! Found workplaceRoles : ${JSON.stringify(
        worker.workplaceRoles
      )}`
    );
    return;
  }
  const salary = CARREFOUR_MISSION_SALARY_GRID_BY_ROLE.find(
    (item) => item.role === carrefourWorkplaceRole.name
  )?.salary;
  if (!salary) {
    logger.error(`No salary matching role ${carrefourWorkplaceRole} found in the Carrefour mission salary grid!`);
    return;
  }
  return salary;
};

export const getCurrentJooncaWorker = async (jooncaMission: Mission): Promise<Worker> => {
  const applications = await fetchApplications({mission: jooncaMission._id});
  const currentJooncaWorker = applications[0].worker;
  return currentJooncaWorker;
};

export const handleWorkerUpdate = async (
  jooncaMission: Mission,
  excelMission: ExcelMission,
  newWorkerDetails: {workerId?: ObjectId; userId?: ObjectId; salary: number}
) => {
  logger.info(`Processing worker update for Carrefour mission with sessionNumber ${excelMission.Session}`);
  const {salary, userId, workerId} = newWorkerDetails;
  if (!userId || !workerId) {
    throw new Error('No userId ou workerid found !');
  }

  /** Mission update */
  //update the salary especially
  const jooncaMissionUpdate = setMissionUpdateQuery(excelMission, jooncaMission, {
    isWorkerReplaced: true,
    newSalary: salary
  });
  await updateMission(jooncaMission._sid!, jooncaMissionUpdate);

  /** Application update */
  //Close the previous worker's application and create a new one for the new worker
  const currentJooncaApplications = await fetchApplications({mission: jooncaMission._id});
  const oldApplication = currentJooncaApplications[0];
  await updateApplication(oldApplication._sid, {$set: {clientStatus: 'cancelled'}});
  const newApplication = await createJooncaApplication(jooncaMission, workerId, userId);

  /** Enrollment update */
  //Close the previous worker's enrollment and create a new one for the new worker
  const currentJooncaEnrollments = await fetchEnrollments({mission: jooncaMission._id});
  const oldEnrollment = currentJooncaEnrollments[0];
  if (!oldEnrollment) {
    logger.error('Previous enrollment not found!');
    return;
  }
  await updateEnrollment(oldEnrollment._sid!, {$set: {clientStatus: 'cancelled'}});
  const newEnrollment = await createJooncaEnrollment(newApplication, jooncaMission, workerId, userId);

  //** OrderForm and/or Timesheet creation */
  await handleOrderFormAndTimesheetCreation(newEnrollment, jooncaMission);
};
