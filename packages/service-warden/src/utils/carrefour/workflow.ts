import {Mission, ObjectId, Organization, Worker} from '@joonca/typings';
import {ExcelMission} from './excelMissions';
import assert from 'assert';
import logger from '../logger';
import {createJooncaMission, updateJooncaMission} from './missions';
import {fetchApplications, fetchEnrollments, updateApplication, updateEnrollment} from 'src/api/joonca';
import {createJooncaApplication, updateJooncaApplication} from './applications';
import {createJooncaEnrollment} from './enrollments';
import {handleOrderFormAndTimesheetCreation} from './timesheets';
import {getCarrefourMissionSalaryFromWorker, getCurrentJooncaWorkerId} from './workers';
import {ProcessResult} from './types';

export const processMissionCreationWorkflow = async (
  excelMission: ExcelMission,
  worker: Worker,
  monMartinOrg: Organization,
  processResult: ProcessResult
) => {
  logger.info(`Creating new Carrefour mission in Joonca  with sessionNumber ${excelMission.Session}.`);
  const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(worker);
  const jooncaMission = await createJooncaMission(monMartinOrg, excelMission, salary);
  processResult.createdMissionsCount++;
  if (workerId && userId) {
    const application = await createJooncaApplication(jooncaMission, workerId, userId);
    processResult.createdApplicationsCount++;

    assert(jooncaMission.status);
    // @NOTE: Joonca won't generate orderForm from enrollment if mission has been cancelled
    const shouldCreateEnrollment = ['scheduled'].includes(jooncaMission.status);

    if (shouldCreateEnrollment) {
      const enrollment = await createJooncaEnrollment(application, jooncaMission, workerId, userId);
      processResult.createdEnrollmentsCount++;

      //@NOTE: either the orderform alone or both the orderform and timesheet will be created
      await handleOrderFormAndTimesheetCreation(enrollment, jooncaMission, processResult);
    }
  }
};

export const processMissionUpdateWorkflow = async (
  jooncaMission: Mission,
  excelMission: ExcelMission,
  worker: Worker,
  processResult: ProcessResult
) => {
  logger.info(`Updating Carrefour mission in Joonca with sessionNumber ${excelMission.Session}.`);
  const currentJooncaWorkerId = await getCurrentJooncaWorkerId(jooncaMission);
  const isWorkerReplaced = worker._id !== currentJooncaWorkerId;
  logger.debug(
    `isWorkerReplaced: ${isWorkerReplaced} -- worker._id: ${worker._id} -- currentJooncaWorkerId: ${currentJooncaWorkerId}`
  );
  const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(worker);
  assert(workerId, 'workerId is undefined!');
  assert(userId, 'userId is undefined!');

  if (isWorkerReplaced) {
    logger.info(`Processing worker replacement from workerId ${currentJooncaWorkerId} to ${workerId} `);
    // handle worker replacement updates on mission, application, enrollment, orderForm and timesheet
    await processWorkerUpdateWorkflow(jooncaMission, excelMission, {salary, userId, workerId}, processResult);
  } else {
    //Mission update
    const updatedJooncaMission = await updateJooncaMission(excelMission, jooncaMission, {
      isWorkerReplaced: false
    });
    processResult.updatedMissionsCount++;

    const oldMissionStatus = jooncaMission.status;
    const newMissionStatus = updatedJooncaMission.status;
    logger.info(
      `Updating mission ${jooncaMission._sid} with sessionNumber ${jooncaMission.missionCustomerData?.sessionNumber} from status ${oldMissionStatus} to ${newMissionStatus}`
    );
    /**  mission passe de publiée (published) à planifiée (scheduled) */
    if (oldMissionStatus === 'published' && newMissionStatus === 'scheduled') {
      //update application, create enrollment and create orderForm
      const updatedJooncaApplication = await updateJooncaApplication(updatedJooncaMission);
      processResult.updatedApplicationsCount++;

      const jooncaEnrollment = await createJooncaEnrollment(
        updatedJooncaApplication,
        updatedJooncaMission,
        workerId,
        userId
      );
      processResult.createdEnrollmentsCount++;

      await handleOrderFormAndTimesheetCreation(jooncaEnrollment, jooncaMission, processResult);
    }
  }
};

const processWorkerUpdateWorkflow = async (
  jooncaMission: Mission,
  excelMission: ExcelMission,
  newWorkerDetails: {workerId?: ObjectId; userId?: ObjectId; salary: number},
  processResult: ProcessResult
) => {
  assert(jooncaMission._id, 'jooncaMission._id is undefined!');
  logger.info(`Processing worker update for Carrefour mission with sessionNumber ${excelMission.Session}`);
  const {salary, userId, workerId} = newWorkerDetails;
  if (!userId || !workerId) {
    throw new Error('No userId ou workerid found !');
  }

  /** Mission update */
  //update the salary especially
  await updateJooncaMission(excelMission, jooncaMission, {
    isWorkerReplaced: true,
    newSalary: salary
  });
  processResult.updatedMissionsCount++;

  /** Application update */
  //Close the previous worker's application and create a new one for the new worker
  const currentJooncaApplications = await fetchApplications({filter: {mission: jooncaMission._id}});
  const oldApplication = currentJooncaApplications[0];
  await updateApplication(oldApplication._sid, {$set: {clientStatus: 'cancelled'}});
  processResult.updatedApplicationsCount++;

  const newApplication = await createJooncaApplication(jooncaMission, workerId, userId);
  processResult.createdApplicationsCount++;

  /** Enrollment update */
  //Close the previous worker's enrollment and create a new one for the new worker
  const currentJooncaEnrollments = await fetchEnrollments({filter: {mission: jooncaMission._id}});
  const oldEnrollment = currentJooncaEnrollments[0];
  if (!oldEnrollment) {
    logger.error('Previous enrollment not found!');
    return;
  }
  await updateEnrollment(oldEnrollment._sid!, {$set: {clientStatus: 'cancelled'}});
  processResult.updatedEnrollmentsCount++;

  const newEnrollment = await createJooncaEnrollment(newApplication, jooncaMission, workerId, userId);
  processResult.createdEnrollmentsCount++;

  //** OrderForm and/or Timesheet creation */
  await handleOrderFormAndTimesheetCreation(newEnrollment, jooncaMission, processResult);
};
