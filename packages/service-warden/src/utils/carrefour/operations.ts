import {Enrollment, Mission, Timesheet} from '@joonca/typings';
import {createJooncaTimesheet} from './timesheets';
import {updateEnrollment, updateMission, updateOrderForm} from 'src/api/joonca';
import {ProcessResult} from './types';
import logger from '../logger';

export const createTimesheetAndUpdateRelatedEntities = async (
  enrollment: Partial<Enrollment>,
  mission: Partial<Mission>,
  processResult?: ProcessResult
): Promise<Partial<Timesheet>> => {
  logger.info(`Creating timesheet and update related entities for mission with _sid: ${mission._sid}`);

  const timesheet = await createJooncaTimesheet(enrollment, mission);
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
