import {ObjectId, Worker} from '@joonca/typings';
import {fetchMonMartinFavouredWorkers, fetchUsers, getWorker} from 'src/api/joonca';
import {getWorkerDetailsFromCarrefourFile} from './excelWorkers';
import {ExcelMission} from './excelMissions';
import {CARREFOUR_MISSION_SALARY_GRID_BY_ROLE} from 'src/config/carrefour';
import assert from 'assert';
import logger from '../logger';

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
  excelMission: ExcelMission
): Promise<{workerId?: ObjectId; userId?: ObjectId; salary: number}> => {
  const {Animateur: workerFullName} = excelMission;
  const jooncaWorker = await searchJooncaWorker(workerFullName);
  if (jooncaWorker) {
    // If no correct workplaceRole was found, we set the salary to 0 and the value should be updated
    // later once the worker has been set a correct workplaceRole
    const salary = matchCarrefourMissionSalaryWithWorkplaceRole(jooncaWorker) ?? 0;
    if (!salary) {
      logger.error(
        `Carrefour mission with sessionNumber ${excelMission.Session} set with salary equal to 0 as no salary matched worker ${jooncaWorker._sid} workplaceRoles`
      );
    }
    return {salary, workerId: jooncaWorker._id, userId: jooncaWorker.user as ObjectId};
  }
  // ---IF worker is not registered, create the mission with a salary equal to 0
  // envoyer aussi un email à PLV pour qu'il vérifie à nouveau que la personne ne s'est pas enregistrée dans Joonca, peut etre que PLV a oublié d'indiquer le _SID dans le fichier Excel
  logger.error(
    `Carrefour mission with sessionNumber ${excelMission.Session} set with salary equal to 0 as no worker was found in Joonca`
  );
  return {salary: 0};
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
