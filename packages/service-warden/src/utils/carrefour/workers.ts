import {Worker} from '@joonca/typings';
import {fetchMonMartinFavouredWorkers, fetchUsers, getWorker} from 'src/api/joonca';
import {getWorkerDetailsFromCarrefourFile} from './excelWorkers';
import logger from '@joonca/utils-logger';
import {ExcelMission} from './excelMissions';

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

export const getMissionSalaryFromWorker = async (
  excelMission: ExcelMission
): Promise<{workerId: string; salary: number}> => {
  const {Animateur: workerFullName} = excelMission;
  // - Check if the worker is registered in Joonca
  // Le fichier Excel doit être mis à jour par Philippe pour comporter une colonne _sid dans le tableau des experts
  // Il suffira juste de vérifier qu'il y a un _sid à côté du nom de l'animateur OU ALORS on vérifie qu'il y a un jobber portant le nom et prénom dans la liste des jobbers monMartin ?
  const jooncaWorker = await searchJooncaWorker(workerFullName);
  if (jooncaWorker) {
    // Replace with an actual check on the salary's table
    return {salary: 550, workerId: jooncaWorker._id?.toString() as string};
  }
  // ---IF worker is not registered, create the mission with a salary equal to 0
  // envoyer aussi un email à PLV pour qu'il vérifie à nouveau que la personne ne s'est pas enregistrée dans Joonca, peut etre que PLV a oublié d'indiquer le _SID dans le fichier Excel
  return {salary: 0, workerId: 'foobar'};
};
