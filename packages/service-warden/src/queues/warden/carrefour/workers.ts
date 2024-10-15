import {Mission, ObjectId, Populated, Worker} from '@joonca/typings';
import assert from 'assert';
import {fetchApplications, fetchMonMartinFavouredWorkers, fetchUsers, getWorker} from 'src/api/joonca';
import {CARREFOUR_MISSION_DEFAULT_SALARY, CARREFOUR_MISSION_SALARY_GRID_BY_ROLE} from 'src/config/carrefour';
import logger from 'src/utils/logger';
import {getWorkerDetailsFromCarrefourFile} from './excelWorkers';

// Returns the worker's data if already registered in Joonca
export const searchJooncaWorker = async (workerFullName: string): Promise<Populated<Worker> | undefined> => {
  const excelWorker = await getWorkerDetailsFromCarrefourFile(workerFullName);

  if (!excelWorker) {
    logger.error(
      `Worker ${workerFullName} was not found in the Excel 'Source' Tab. Searching for worker's data in Joonca directly...`
    );
    return (await getFavouredJooncaWorkerByFullName(workerFullName)) as Populated<Worker>;
  }

  if (excelWorker?.['SID Joonca']) {
    const worker = await getWorker(excelWorker['SID Joonca'], {population: {user: 1}});
    return worker as Populated<Worker>;
  }

  if (excelWorker?.['Email Expert']) {
    const searchUserByEmail = await fetchUsers({filter: {email: excelWorker['Email Expert']}, population: {worker: 1}});
    if (searchUserByEmail && searchUserByEmail.length > 1) {
      throw new Error('getJooncaWorker found multiple users registered with the same email!');
    }
    if (searchUserByEmail.length === 0) {
      logger.error(`No worker with email ${excelWorker['Email Expert']} were found in Joonca! Aborting...`);
      return;
    }
    return searchUserByEmail[0].worker as Populated<Worker>;
  }

  if (excelWorker?.['Nom Expert']) {
    return (await getFavouredJooncaWorkerByFullName(excelWorker['Nom Expert'])) as Populated<Worker>;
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
  jooncaWorker: Populated<Worker>
): Promise<{workerId?: ObjectId; userId?: ObjectId; salary: number}> => {
  // If no correct workplaceRole was found, we set the salary to 0 and the value should be updated
  // later once the worker has been set a correct workplaceRole
  let salary = matchCarrefourMissionSalaryWithWorkplaceRole(jooncaWorker as Worker) ?? 0;
  if (!salary) {
    logger.error(`Could not find salary of worker ${jooncaWorker._sid} for Carrefour mission`);
    // Setting the salary to default
    salary = CARREFOUR_MISSION_DEFAULT_SALARY;
  }
  const userId = jooncaWorker.user?._id ?? jooncaWorker.user;
  return {salary, workerId: jooncaWorker._id, userId};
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

export const getCurrentJooncaWorkerId = async (jooncaMission: Mission): Promise<Worker['_id']> => {
  const applications = await fetchApplications({
    filter: {mission: jooncaMission._id, status: {$in: ['accepted', 'confirmed']}},
    sort: {updatedAt: -1}
  });
  const currentJooncaWorker = applications[0].worker;
  return currentJooncaWorker;
};
