import type {Mission, MissionDateSlot, MissionDateSlotsVirtuals, MissionOtherVirtuals} from '@joonca/typings';
import type {Model} from '@mongozest/core';
import assert from 'assert';
import dayjs from 'dayjs';
import {isUndefined} from 'lodash';
import {asDate, combineDateTime, getMinutes, getTime, isValidDate, moveDate} from 'src/utils/date';
import {MISSION_DEFAULTS} from '../defaults';

export const getFlexibleCounts = (flexibleHourCount: number) => {
  return {
    dayCount: Math.ceil(flexibleHourCount / 24),
    hourCount: Math.ceil(flexibleHourCount),
    minuteCount: Math.ceil(flexibleHourCount * 60)
  };
};

export const reduceDateSlotsDetails = (dateSlots: MissionDateSlot[] = []): Required<MissionDateSlotsVirtuals> => {
  // @TODO use http://momentjs.com/timezone/docs/ for TZ !== server
  assert(dateSlots.length > 0, 'Invalid dateSlots.length === 0');
  const dateSlotsDetails = dateSlots.reduce<Required<MissionDateSlotsVirtuals>>(
    (soFar, dateSlot) => {
      const {startDate, startTime, endDate, endTime, weekDays} = dateSlot;
      assert(startDate && startTime && endDate && endTime, 'Invalid schedule');

      const endsNextDay = new Date(endTime) <= new Date(startTime);
      // startsAt, endsAt extremums
      const startsAt = combineDateTime(startDate, startTime);
      const endsAt = combineDateTime(!endsNextDay ? endDate : moveDate(endDate, 1), endTime);

      if (!soFar.startsAt || getTime(startsAt) < getTime(soFar.startsAt)) {
        soFar.startsAt = asDate(startsAt);
      }
      if (!soFar.endsAt || getTime(endsAt) > getTime(soFar.endsAt)) {
        soFar.endsAt = asDate(endsAt);
      }
      // counts
      // @TODO test Z
      let slotDayCount = 0;
      for (let t = getTime(startsAt); t <= getTime(endsAt); t += 864e5) {
        const date = new Date(t);
        if (!weekDays || weekDays.includes(date.getDay())) {
          slotDayCount += 1;
        }
      }

      const slotMinuteCount = Math.ceil(
        endsNextDay
          ? 24 * 60 - getMinutes(startTime) + getMinutes(endTime)
          : getMinutes(endTime) - getMinutes(startTime)
      );
      const slotHourCount = Math.ceil(slotMinuteCount / 60);

      soFar.dayCount += slotDayCount;
      soFar.minuteCount += slotMinuteCount;
      soFar.hourCount += slotDayCount * slotHourCount;

      return soFar;
    },
    ({
      startsAt: undefined,
      endsAt: undefined,
      dayCount: 0,
      hourCount: 0,
      minuteCount: 0
    } as unknown) as Required<MissionDateSlotsVirtuals>
  );
  // Checks
  assert(dateSlotsDetails.startsAt && isValidDate(dateSlotsDetails.startsAt), 'Invalid dateSlotsDetails.startsAt');
  assert(dateSlotsDetails.endsAt && isValidDate(dateSlotsDetails.endsAt), 'Invalid dateSlotsDetails.endsAt');
  return dateSlotsDetails;
};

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
    startsAt: {bsonType: 'date', required: true},
    endsAt: {bsonType: 'date', required: true},
    dayCount: {bsonType: 'int', required: true},
    hourCount: {bsonType: 'double', required: true},
    minuteCount: {bsonType: 'double', required: true},
    hasMultipleDates: {bsonType: 'bool', required: true, default: false},
    hasFlexibleHours: {bsonType: 'bool', required: true, default: false},
    estimatedFlexibleHours: {bsonType: 'double', required: true, default: 0},
    ofVariableDuration: {bsonType: 'bool', required: true, default: false},
    estimatedDriftHours: {bsonType: 'double', required: true, default: 0},
    enrollmentDeadline: {bsonType: 'date', required: true},
    enrollmentDeadlineHours: {bsonType: 'int', required: true, default: MISSION_DEFAULTS.enrollmentDeadlineHours},
    meetingTime: {bsonType: 'date', required: true},
    meetingTimeMinutes: {bsonType: 'int', required: true, default: MISSION_DEFAULTS.meetingTimeMinutes},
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
    const {startsAt, endsAt, ...dateSlotCounts} = reduceDateSlotsDetails(dateSlots);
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
      const {startsAt, endsAt, ...dateSlotCounts} = reduceDateSlotsDetails(dateSlots);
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
