import {Application, Enrollment, Mission, ObjectId, Timesheet} from '@joonca/typings';
import {createJooncaTimesheetAndNotifyWorker, handleOrderFormAndTimesheetCreation} from './timesheets';
import {fetchEnrollments, updateEnrollment, updateMission, updateOrderForm} from 'src/api/joonca';
import {ExcelMission, ProcessResult, ValidCarrefourMissionStatus} from './types';
import logger from 'src/utils/logger';
import {canMissionStatusTransition, getMissionStatus, updateJooncaMission} from './missions';
import {updateJooncaApplication} from './applications';
import {createJooncaEnrollment, updateJooncaEnrollment} from './enrollments';

export const createTimesheetAndUpdateRelatedEntities = async (
  enrollment: Partial<Enrollment>,
  mission: Partial<Mission>,
  processResult?: ProcessResult
): Promise<Partial<Timesheet>> => {
  logger.info(`Creating timesheet and update related entities for mission with _sid: ${mission._sid}`);

  const timesheet = await createJooncaTimesheetAndNotifyWorker(enrollment, mission);
  //update mission
  await updateMission(mission._sid!, {$set: {status: 'ended'}});
  //update enrollment
  await updateEnrollment(enrollment._sid!, {$set: {timesheet: timesheet._id, status: 'performed'}});
  //update orderForm
  await updateOrderForm(enrollment.orderForm!.toString(), {$set: {timesheet: timesheet._id}});
  if (processResult) {
    processResult.createdTimesheetsCount++;
    processResult.updatedEnrollmentsCount++;
    processResult.updatedMissionsCount++;
    processResult.updatedOrderFormsCount++;
  }
  return timesheet;
};

export const updateMissionAndRelatedEntities = async (
  excelMission: ExcelMission,
  jooncaMission: Mission,
  workerDetails: {workerId?: ObjectId; userId?: ObjectId; salary: number},
  processResult: ProcessResult
) => {
  const oldMissionStatus = jooncaMission.status as ValidCarrefourMissionStatus;
  const newMissionStatus = getMissionStatus(excelMission) as ValidCarrefourMissionStatus;
  if (!oldMissionStatus || !newMissionStatus) {
    throw new Error('Mission status should not be undefined');
  }
  if (!canMissionStatusTransition(oldMissionStatus, newMissionStatus)) {
    logger.error(
      `Mission status should not transition from ${oldMissionStatus} to ${newMissionStatus}. Aborting mission and related entities updates...`
    );
    return;
  }

  /**  mission passe de scheduled (planifiée) à ended (annulée) */
  if (oldMissionStatus === 'scheduled' && newMissionStatus === 'ended') {
    const enrollments = await fetchEnrollments({filter: {mission: jooncaMission._id}, population: {mission: 1}});
    if (enrollments.length > 1) {
      throw new Error('Found multiple enrollments linked to the same OrderForm!');
    }
    const jooncaEnrollment = enrollments[0];
    await createTimesheetAndUpdateRelatedEntities(jooncaEnrollment, jooncaMission, processResult);
  } else {
    /** Manage other mission's status updates */
    //Mission update
    const updatedJooncaMission = await updateJooncaMission(excelMission, jooncaMission, {
      isWorkerReplaced: false
    });
    processResult.updatedMissionsCount++;

    logger.info(
      `Updating mission ${jooncaMission._sid} with sessionNumber ${jooncaMission.missionCustomerData?.sessionNumber} from status ${oldMissionStatus} to ${newMissionStatus}`
    );

    const {userId, workerId} = workerDetails;
    if (!userId || !workerId) {
      throw new Error('No userId ou workerid found !');
    }

    /**  mission passe de published (publiée) à scheduled (publiée) */
    if (oldMissionStatus === 'published' && newMissionStatus === 'scheduled') {
      //update application, create enrollment + orderForm and maybe timesheet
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

    /** mission passe de published (publiée) à cancelled (annulée) */
    if (oldMissionStatus === 'published' && newMissionStatus === 'cancelled') {
      await updateJooncaApplication(updatedJooncaMission);
      processResult.updatedApplicationsCount++;
    }

    /**  mission passe de scheduled (planifiée) à cancelled (annulée) */
    if (oldMissionStatus === 'scheduled' && newMissionStatus === 'cancelled') {
      //update application, update enrollment (but don't touch the potential orderForm, timesheet and invoice)
      const updatedJooncaApplication = await updateJooncaApplication(updatedJooncaMission);
      processResult.updatedApplicationsCount++;

      await updateJooncaEnrollment(updatedJooncaApplication as Application, updatedJooncaMission);
      processResult.updatedEnrollmentsCount++;
    }
  }
};
