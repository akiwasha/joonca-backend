import {Application, Enrollment, Mission, ObjectId, Organization, Populated, Worker} from '@joonca/typings';
import assert from 'assert';
import logger from 'src/utils/logger';
import {checkIfMissionIsFinished, createJooncaMission, updateJooncaMission} from './missions';
import {
  fetchApplications,
  fetchEnrollments,
  fetchOrderForms,
  updateApplication,
  updateEnrollment
} from 'src/api/joonca';
import {createJooncaApplication} from './applications';
import {createJooncaEnrollment, shouldCreateEnrollment, updateJooncaEnrollment} from './enrollments';
import {handleOrderFormAndTimesheetCreation} from './timesheets';
import {getCarrefourMissionSalaryFromWorker, getCurrentJooncaWorkerId} from './workers';
import {ExcelMission, ProcessResult} from './types';
import {createTimesheetAndUpdateRelatedEntities, updateMissionAndRelatedEntities} from './operations';

export const processMissionCreationWorkflow = async (
  excelMission: ExcelMission,
  worker: Populated<Worker>,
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

    // @NOTE: Joonca won't generate orderForm from enrollment if mission has been cancelled
    if (shouldCreateEnrollment(jooncaMission as Mission)) {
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
  worker: Populated<Worker>,
  processResult: ProcessResult
) => {
  logger.info(`Updating Carrefour mission in Joonca with sessionNumber ${excelMission.Session}.`);
  const currentJooncaWorkerId = await getCurrentJooncaWorkerId(jooncaMission);
  const isWorkerReplaced = worker._id !== currentJooncaWorkerId;
  const {salary, workerId, userId} = await getCarrefourMissionSalaryFromWorker(worker);
  assert(workerId, 'workerId is undefined!');
  assert(userId, 'userId is undefined!');

  if (isWorkerReplaced) {
    logger.info(`Processing worker replacement from workerId ${currentJooncaWorkerId} to ${workerId}`);
    // handle worker replacement updates on mission, application, enrollment, orderForm and timesheet
    await processWorkerUpdateWorkflow(excelMission, jooncaMission, {salary, userId, workerId}, processResult);
  } else {
    await updateMissionAndRelatedEntities(excelMission, jooncaMission, {salary, userId, workerId}, processResult);
  }
};

export const processPastMissionsWithoutTimesheets = async (processResult: ProcessResult) => {
  const carrefourOrderForms = await fetchOrderForms({
    filter: {'data.mission.isCarrefourMission': true, isClosed: false}
  });
  const carrefourOrderFormsWithoutTimesheet = carrefourOrderForms.filter((mission) => !mission.timesheet);
  logger.info(
    `There are ${carrefourOrderFormsWithoutTimesheet.length} carrefour missions that have orderForms but no timesheet. Checking if some are already performed...`
  );

  if (carrefourOrderFormsWithoutTimesheet.length > 0) {
    logger.info(
      `Checking if ${carrefourOrderFormsWithoutTimesheet.length} carrefour missions without timesheets are already performed...`
    );
    for (const orderForm of carrefourOrderFormsWithoutTimesheet) {
      const enrollments = await fetchEnrollments({filter: {orderForm: orderForm._id}, population: {mission: 1}});
      if (enrollments.length > 1) {
        throw new Error('Found multiple enrollments linked to the same OrderForm!');
      }
      const jooncaEnrollment = enrollments[0];
      const jooncaMission = jooncaEnrollment.mission as Mission;
      const isMissionFinished = checkIfMissionIsFinished(jooncaMission);
      if (isMissionFinished) {
        await createTimesheetAndUpdateRelatedEntities(jooncaEnrollment, jooncaMission, processResult);
      }
    }
  }
};

const processWorkerUpdateWorkflow = async (
  excelMission: ExcelMission,
  jooncaMission: Mission,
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
  const updatedMission = await updateJooncaMission(excelMission, jooncaMission, {
    isWorkerReplaced: true,
    newSalary: salary
  });
  processResult.updatedMissionsCount++;

  /** Application update */
  //Close the previous worker's application and create a new one for the new worker
  const currentJooncaApplications = await fetchApplications({
    filter: {mission: jooncaMission._id},
    sort: {updatedAt: -1}
  });
  const oldApplication = currentJooncaApplications[0];
  await updateApplication(oldApplication._sid, {$set: {clientStatus: 'cancelled'}});
  processResult.updatedApplicationsCount++;

  //checking if the new worker was previously planned for the mission (in the case that the foreseen worker was X, then Y, then X again)
  const oldApplicationsLinkedToNewWorker = await fetchApplications({
    filter: {mission: jooncaMission._id, worker: workerId, user: userId}
  });
  let newApplication: Partial<Application>;
  if (oldApplicationsLinkedToNewWorker.length === 0) {
    newApplication = await createJooncaApplication(jooncaMission, workerId, userId);
    processResult.createdApplicationsCount++;
  } else {
    newApplication = await updateApplication(oldApplicationsLinkedToNewWorker[0]._sid, {
      $set: {clientStatus: 'accepted'}
    });
    processResult.updatedApplicationsCount++;
  }

  /** Enrollment update */
  //Close the previous worker's enrollment and create a new one for the new worker
  const currentJooncaEnrollments = await fetchEnrollments({
    filter: {mission: jooncaMission._id},
    sort: {updatedAt: -1}
  });
  const oldEnrollment = currentJooncaEnrollments[0];
  if (oldEnrollment) {
    await updateEnrollment(oldEnrollment._sid!, {$set: {status: 'cancelled'}});
    processResult.updatedEnrollmentsCount++;
  }

  if (shouldCreateEnrollment(updatedMission)) {
    //checking if the new worker was previously scheduled for the mission (in the case that the scheduled worker was X, then Y, then X again)
    const oldEnrollmentsLinkedToNewWorker = await fetchEnrollments({
      filter: {mission: jooncaMission._id, worker: workerId, user: userId}
    });
    let newEnrollment: Partial<Enrollment>;
    if (oldEnrollmentsLinkedToNewWorker.length === 0) {
      newEnrollment = await createJooncaEnrollment(newApplication, updatedMission, workerId, userId);
      processResult.createdEnrollmentsCount++;
    } else {
      newEnrollment = await updateJooncaEnrollment(newApplication as Application, updatedMission);
      processResult.updatedEnrollmentsCount++;
    }

    //** OrderForm and/or Timesheet creation */
    await handleOrderFormAndTimesheetCreation(newEnrollment, jooncaMission, processResult);
  }
  processResult.replacedWorkersCount++;
};
