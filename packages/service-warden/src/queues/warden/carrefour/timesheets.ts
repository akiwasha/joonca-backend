import {
  Enrollment,
  Mission,
  Timesheet,
  TimesheetHoursPluginProps,
  TimesheetStatus,
  TimesheetWorkPeriod,
  UserRole
} from '@joonca/typings';
import assert from 'assert';
import {createTimesheet} from 'src/api/joonca';
import dayjs from 'dayjs';
import {Decimal128 as Decimal} from 'mongodb';
import {asDate, getMinutes, getTime, isValidDate} from 'src/utils';
import {wardenQueue} from 'src/index';
import {ProcessResult} from './types';
import {notificationsQueue} from '@joonca/bridge-notifications';

export const areTimesheetCreationConditionsMet = (enrollment: Partial<Enrollment>, mission: Partial<Mission>) => {
  assert(enrollment, 'Enrollment must not be undefined.');
  assert(mission.endsAt, 'Mission endsAt property must not be undefined.');
  assert(enrollment.status, 'Enrollment status property must not be undefined.');

  const isMissionFinished = new Date(mission.endsAt) < new Date();

  if (['confirmed', 'performed'].includes(enrollment.status) && isMissionFinished) {
    return true;
  }
  return false;
};

const createJooncaTimesheet = async (
  enrollment: Partial<Enrollment>,
  mission: Partial<Mission>
): Promise<Partial<Timesheet>> => {
  const CREATE_CARREFOUR_MISSION_TIMESHEET_BODY = prepareTimesheetData(enrollment as Enrollment, mission as Mission);
  return await createTimesheet(CREATE_CARREFOUR_MISSION_TIMESHEET_BODY);
};

export const createJooncaTimesheetAndNotifyWorker = async (
  enrollment: Partial<Enrollment>,
  mission: Partial<Mission>
): Promise<Partial<Timesheet>> => {
  const timesheet = await createJooncaTimesheet(enrollment, mission);
  if (timesheet.status === 'submitted') {
    await notificationsQueue.add('notifyWorkerAboutSubmittedTimesheet', {timesheetSid: timesheet._sid});
  }
  return timesheet;
};

const prepareTimesheetData = (enrollment: Enrollment, mission: Mission): Partial<Timesheet> => {
  const {
    mission: maybePopulatedMission,
    position: positionId,
    organization: organizationId,
    orderForm: orderFormId,
    _id: enrollmentId,
    _sid: enrollmentSid,
    worker: workerId,
    user: userId,
    status: enrollmentStatus
  } = enrollment;
  if (!enrollmentStatus) {
    throw new Error(`No status set for enrollment ${enrollmentSid} !`);
  }
  assert(mission.dateSlots, 'Mission.dateSlots must not be undefined!');
  const workPeriods = getWorkPeriods(mission.dateSlots);
  return {
    //@ts-ignore
    mission: maybePopulatedMission._id ? maybePopulatedMission._id : maybePopulatedMission,
    position: positionId,
    organization: organizationId,
    orderForm: orderFormId,
    enrollment: enrollmentId!,
    worker: workerId,
    user: userId,
    ...(enrollment.expenseReport && {expenseReport: enrollment.expenseReport}),
    ...(enrollment.orderForm && {orderForm: enrollment.orderForm}),
    ...getTimesheetStatuses(),
    ...getTimesheetVirtuals(),
    workPeriods,
    ...reduceWorkPeriodsDetails(workPeriods),
    blames: []
  };
};

const getTimesheetStatuses = () => {
  return {status: 'submitted', statusRole: 'client'} as {status: TimesheetStatus; statusRole: UserRole};
};

const getTimesheetVirtuals = () => {
  return {wasBlacklisted: false, wasFullfilled: true};
};

const getWorkPeriods = (dateSlots: Mission['dateSlots']) => {
  const workPeriods = dateSlots.map(({startDate, startTime, endDate, endTime}) => ({
    startDate: dayjs.utc(`${startDate.toString().slice(0, 10)}T${startTime.toString().slice(11, 19)}`).toDate(),
    endDate: dayjs.utc(`${endDate.toString().slice(0, 10)}T${endTime.toString().slice(11, 19)}`).toDate()
  }));
  return workPeriods as unknown as TimesheetWorkPeriod[];
};

const reduceWorkPeriodsDetails = (workPeriods: TimesheetWorkPeriod[]): TimesheetHoursPluginProps => {
  // @TODO use http://momentjs.com/timezone/docs/ for TZ !== server
  const {startsAt, endsAt, minuteCount} = workPeriods.reduce<Omit<TimesheetHoursPluginProps, 'hourCount'>>(
    (soFar, workPeriod) => {
      const {startDate, endDate} = workPeriod;
      assert(startDate && endDate, 'Invalid workPeriod');
      // startsAt, endsAt extremums
      const endsNextDay = false;

      if (!soFar.startsAt || getTime(startDate) < getTime(soFar.startsAt)) {
        soFar.startsAt = asDate(startDate);
      }
      if (!soFar.endsAt || getTime(endDate) > getTime(soFar.endsAt)) {
        soFar.endsAt = asDate(endDate);
      }

      const slotMinuteCount = Math.ceil(
        endsNextDay
          ? 24 * 60 - getMinutes(startDate) + getMinutes(endDate)
          : getMinutes(endDate) - getMinutes(startDate)
      );
      soFar.minuteCount += slotMinuteCount;
      return soFar;
    },
    {startsAt: new Date(12e12), endsAt: new Date(0), minuteCount: 0}
  );
  const hourCount = Number(Decimal.fromString(`${(minuteCount / 60).toFixed(2)}`));
  // Checks
  assert(startsAt && isValidDate(startsAt), 'Invalid workPeriodsDetails.startsAt');
  assert(endsAt && isValidDate(endsAt), 'Invalid workPeriodsDetails.endsAt');
  return {
    startsAt,
    endsAt,
    minuteCount,
    hourCount
  };
};

export const handleOrderFormAndTimesheetCreation = async (
  jooncaEnrollment: Partial<Enrollment>,
  jooncaMission: Partial<Mission>,
  processResult: ProcessResult
) => {
  //@NOTE: either the orderform alone or both the orderform and timesheet will be created
  const shouldCreateTimesheet = areTimesheetCreationConditionsMet(jooncaEnrollment, jooncaMission);
  if (shouldCreateTimesheet) {
    //create OrderForm + Timesheet
    await wardenQueue.add('createOrderFormAndTimesheetFromEnrollment', {
      enrollmentSid: jooncaEnrollment._sid
    });
    processResult.createdOrderFormsCount++;
  } else {
    //create Orderform only
    await wardenQueue.add('createOrderFormFromEnrollment', {enrollmentSid: jooncaEnrollment._sid});
    processResult.createdOrderFormsCount++;
  }
};
