import type {Mission, MissionDateSlot, MissionDateSlotsVirtuals, MissionOtherVirtuals} from '@joonca/typings';
import type {Model} from '@mongozest/core';
import assert from 'assert';
import dayjs, {Dayjs} from 'dayjs';
import {isUndefined} from 'lodash';
import {asDate, combineDateTime, getMinutes, getTime, isValidDate, moveDate} from 'src/utils/date';
import {MISSION_DEFAULTS} from '../defaults';
import {calculateDateSlotsDetails, getDateSlotsDetails} from 'src/utils/dateSlots';

export const getFlexibleCounts = (flexibleHourCount: number) => {
  return {
    dayCount: Math.ceil(flexibleHourCount / 24),
    hourCount: Math.ceil(flexibleHourCount),
    minuteCount: Math.ceil(flexibleHourCount * 60)
  };
};

//

const reduceOtherVirtuals = ({
  startsAt,
  // dateSlots,
  enrollmentDeadlineHours,
  meetingTimeMinutes
}: Required<
  Pick<Mission, 'startsAt' | 'dateSlots' | 'enrollmentDeadlineHours' | 'meetingTimeMinutes'>
>): Required<MissionOtherVirtuals> => {
  const enrollmentDeadline = dayjs(startsAt)
    .subtract(enrollmentDeadlineHours || 0, 'hour')
    .toDate();
  const meetingTime = dayjs(startsAt)
    .subtract(meetingTimeMinutes || 0, 'minute')
    .toDate();
  // @NOTE might be needed by slot in the future
  // const estimatedDriftHours = dateSlots.reduce((soFar, {estimatedDriftHours = 0}) => soFar + estimatedDriftHours, 0);
  return {enrollmentDeadline, meetingTime /*, estimatedDriftHours */};
};

export const missionDatesPlugin = (model: Model<Mission>): void => {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date', required: false},
    endsAt: {bsonType: 'date', required: false},
    dayCount: {bsonType: 'int', required: false},
    hourCount: {bsonType: 'double', required: false},
    minuteCount: {bsonType: 'double', required: false},
    hasMultipleDates: {bsonType: 'bool', required: false, default: false},
    hasFlexibleHours: {bsonType: 'bool', required: false, default: false},
    estimatedFlexibleHours: {bsonType: 'double', required: false, default: 0},
    ofVariableDuration: {bsonType: 'bool', required: false, default: false},
    estimatedDriftHours: {bsonType: 'double', required: false, default: 0},
    enrollmentDeadline: {bsonType: 'date', required: false},
    enrollmentDeadlineHours: {bsonType: 'int', required: false, default: MISSION_DEFAULTS.enrollmentDeadlineHours},
    meetingTime: {bsonType: 'date', required: false},
    meetingTimeMinutes: {bsonType: 'int', required: false, default: MISSION_DEFAULTS.meetingTimeMinutes},
    weekDays: {bsonType: 'array', required: false, items: {bsonType: 'int'}}
  });

  model.pre('insert', async (_operation, insert) => {
    const {
      dateSlots,
      enrollmentDeadlineHours = MISSION_DEFAULTS.enrollmentDeadlineHours,
      meetingTimeMinutes = MISSION_DEFAULTS.meetingTimeMinutes,
      estimatedDriftHours = MISSION_DEFAULTS.estimatedDriftHours,
      ofVariableDuration,
      hasFlexibleHours,
      estimatedFlexibleHours
    } = insert;
    if (dateSlots && dateSlots.length > 0) {
      const {startsAt, endsAt, ...dateSlotCounts} = calculateDateSlotsDetails(dateSlots);
      const {dayCount, hourCount, minuteCount} = hasFlexibleHours
        ? getFlexibleCounts(estimatedFlexibleHours)
        : dateSlotCounts;
      const {enrollmentDeadline, meetingTime} = reduceOtherVirtuals({
        startsAt,
        dateSlots,
        enrollmentDeadlineHours,
        meetingTimeMinutes
      });
      Object.assign(insert, {
        startsAt,
        endsAt,
        dayCount,
        hourCount,
        minuteCount,
        enrollmentDeadline,
        meetingTime,
        estimatedDriftHours,
        ofVariableDuration: isUndefined(ofVariableDuration) ? estimatedDriftHours > 0 : ofVariableDuration
      });
    }
  });

  model.pre('update', async (operation, filter, update) => {
    const method = operation.get('method');
    if (update.$set && update.$set.dateSlots) {
      assert(['findOneAndUpdate'].includes(method), 'Multiple dateSlots updates is not supported');
      const {
        dateSlots,
        enrollmentDeadlineHours: nextEnrollmentDeadlineHours,
        meetingTimeMinutes: nextMeetingTimeMinutes,
        hasFlexibleHours: nextHasFlexibleHours,
        estimatedFlexibleHours: nextEstimatedFlexibleHours
      } = update.$set;

      const existingMission = await model.findOne(filter, {
        projection: {enrollmentDeadlineHours: 1, meetingTimeMinutes: 1, hasFlexibleHours: 1, estimatedFlexibleHours: 1}
      });
      assert(existingMission, 'Did not found existing mission when updating dateSlots');
      const {
        enrollmentDeadlineHours: prevEnrollmentDeadlineHours,
        meetingTimeMinutes: prevMeetingTimeMinutes,
        hasFlexibleHours: prevHasFlexibleHours,
        estimatedFlexibleHours: prevEstimatedFlexibleHours
      } = existingMission;
      const hasFlexibleHours = nextHasFlexibleHours ?? prevHasFlexibleHours;
      const estimatedFlexibleHours = nextEstimatedFlexibleHours ?? prevEstimatedFlexibleHours;

      const {startsAt, endsAt, ...dateSlotCounts} = calculateDateSlotsDetails(dateSlots);

      const {dayCount, hourCount, minuteCount} = hasFlexibleHours
        ? getFlexibleCounts(estimatedFlexibleHours)
        : dateSlotCounts;
      const enrollmentDeadlineHours = nextEnrollmentDeadlineHours ?? prevEnrollmentDeadlineHours;
      const meetingTimeMinutes = nextMeetingTimeMinutes ?? prevMeetingTimeMinutes;
      const {enrollmentDeadline, meetingTime, estimatedDriftHours} = reduceOtherVirtuals({
        startsAt,
        dateSlots,
        enrollmentDeadlineHours,
        meetingTimeMinutes
      });
      Object.assign(update.$set, {
        startsAt,
        endsAt,
        dayCount,
        hourCount,
        minuteCount,
        enrollmentDeadline,
        meetingTime,
        estimatedDriftHours
      });
    }
  });
};

// -------- UNUSED functions ---------

function areDatesContiguous(date1: Dayjs, date2: Dayjs): boolean {
  const isDate1BeforeDate2 = date1.isBefore(date2, 'day');
  const isDate2BeforeDate1 = date2.isBefore(date1, 'day');

  return isDate1BeforeDate2 || isDate2BeforeDate1;
}

function countContiguousDates(dateRanges: MissionDateSlot[]): number {
  let count = 0;
  for (let i = 0; i < dateRanges.length - 1; i++) {
    const currentRange = dateRanges[i];
    const nextRange = dateRanges[i + 1];

    const startDate = dayjs(currentRange.endDate);
    const endDate = dayjs(nextRange.startDate);

    const endsNextDay = dayjs(currentRange.endTime).isAfter(dayjs(currentRange.startTime), 'day');

    if (areDatesContiguous(startDate, endDate) && endsNextDay) {
      if (i > 0) {
        count++;
      }
    }
  }

  return count;
}

const countContiguousWeekDays = (weekDays: number[]): number => {
  let count = 0;
  for (let i = 0; i < weekDays.length - 1; i++) {
    const currentWeekDay = weekDays[i];
    const nextWeekDay = weekDays[i + 1];

    if (nextWeekDay - currentWeekDay === 1) {
      count++;
    }
  }

  return count;
};

const countDuplicateDays = (dateSlots: MissionDateSlot[]): number => {
  const startDateSet = new Set();
  let duplicateDays = 0;
  for (const {startDate} of dateSlots) {
    if (startDateSet.has(startDate)) {
      duplicateDays++;
    } else {
      startDateSet.add(startDate);
    }
  }
  return duplicateDays;
};

const getDayCountInitialValue = (dateSlots: MissionDateSlot[]): number => {
  const contigousDaysCount = countContiguousDates(dateSlots);
  const duplicateDays = countDuplicateDays(dateSlots);
  const dayCountInitialValue = 0 - contigousDaysCount;
  if (duplicateDays > 0) {
    return dayCountInitialValue - duplicateDays;
  }
  return dayCountInitialValue;
};

export const reduceDateSlotsDetails = (dateSlots: MissionDateSlot[] = []): Required<MissionDateSlotsVirtuals> => {
  assert(dateSlots.length > 0, 'Invalid dateSlots.length === 0');

  const dayCountInitialValue = getDayCountInitialValue(dateSlots);

  const dateSlotsDetails = dateSlots.reduce<Required<MissionDateSlotsVirtuals>>(
    (soFar, dateSlot) => {
      const {startDate, startTime, endDate, endTime, weekDays} = dateSlot;
      assert(startDate && startTime && endDate && endTime, 'Invalid schedule');
      const endsNextDay = dayjs(endTime).isAfter(dayjs(startTime), 'day');

      // startsAt, endsAt extremums
      const startsAt = combineDateTime(startDate, startTime);
      const endsAt = combineDateTime(!endsNextDay ? endDate : moveDate(endDate, 1), endTime);

      if (!soFar.startsAt || getTime(startsAt) < getTime(soFar.startsAt)) {
        soFar.startsAt = asDate(startsAt);
      }
      if (!soFar.endsAt || getTime(endsAt) > getTime(soFar.endsAt)) {
        soFar.endsAt = asDate(endsAt);
      }

      let slotDayCount = 0;
      for (let t = getTime(startsAt); t <= getTime(endsAt); t += 864e5) {
        const date = asDate(new Date(t));
        if (!weekDays || weekDays.includes(date.getDay())) {
          slotDayCount += 1;
        }
        if (endsNextDay) {
          if (weekDays && weekDays.length < 7) {
            for (let i = 0; i < weekDays.length; i++) {
              if (weekDays[i] === date.getDay()) {
                slotDayCount += 1;
              }
            }
          } else {
            slotDayCount += 1;
          }
        }
      }

      const slotMinuteCount = !endsNextDay
        ? Math.ceil(getMinutes(endTime) - getMinutes(startTime)) * slotDayCount
        : endsNextDay && weekDays && weekDays.length < 7
        ? Math.ceil(getMinutes(endTime) - getMinutes(startTime)) * weekDays.length
        : Math.ceil(getMinutes(endTime) - getMinutes(startTime));

      const slotHourCount = Math.ceil(slotMinuteCount / 60);

      soFar.dayCount += slotDayCount;
      soFar.minuteCount += slotMinuteCount;
      soFar.hourCount += slotHourCount;

      return soFar;
    },
    {
      startsAt: undefined,
      endsAt: undefined,
      dayCount: dayCountInitialValue,
      hourCount: 0,
      minuteCount: 0
    } as unknown as Required<MissionDateSlotsVirtuals>
  );

  // Checks
  assert(dateSlotsDetails.startsAt && isValidDate(dateSlotsDetails.startsAt), 'Invalid dateSlotsDetails.startsAt');
  assert(dateSlotsDetails.endsAt && isValidDate(dateSlotsDetails.endsAt), 'Invalid dateSlotsDetails.endsAt');
  return {...dateSlotsDetails};
};
