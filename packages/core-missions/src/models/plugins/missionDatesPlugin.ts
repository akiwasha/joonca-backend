import {Model} from '@mongozest/core';
import assert from 'assert';
import dayjs from 'dayjs';
import {isUndefined} from 'lodash';
import {FilterQuery, UpdateQuery} from 'mongodb';
import {DateSlot} from 'src/models/schemas';
import {asDate, combineDateTime, getMinutes, getTime, isValidDate, moveDate} from 'src/utils/date';
import {MissionSchema, MISSION_DEFAULTS} from '../mission';
// import createError from 'http-errors';

export interface MissionSchemaDatesProps {
  startsAt: Date;
  endsAt: Date;
  dayCount: number;
  hourCount: number;
  enrollmentDeadline: Date;
  meetingTime: Date;
}

export const reduceDateSlotsDetails = (dateSlots: Array<DateSlot> = []) => {
  // @TODO use http://momentjs.com/timezone/docs/ for TZ !== server
  const dateSlotsDetails = dateSlots.reduce(
    (soFar: {[s: string]: any}, dateSlot: DateSlot) => {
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
      soFar.hourCount += slotDayCount * slotHourCount;

      return soFar;
    },
    {startsAt: undefined, endsAt: undefined, dayCount: 0, hourCount: 0}
  );
  // Checks
  assert(dateSlotsDetails.startsAt && isValidDate(dateSlotsDetails.startsAt), 'Invalid dateSlotsDetails.startsAt');
  assert(dateSlotsDetails.endsAt && isValidDate(dateSlotsDetails.endsAt), 'Invalid dateSlotsDetails.endsAt');
  return dateSlotsDetails as MissionSchemaDatesProps;
};

const reduceOtherVirtuals = ({
  startsAt,
  dateSlots,
  enrollmentDeadlineHours,
  meetingTimeMinutes
}: Partial<MissionSchema>) => {
  const enrollmentDeadline = dayjs(startsAt)
    .subtract(enrollmentDeadlineHours || 0, 'hour')
    .toDate();
  const meetingTime = dayjs(startsAt).subtract(meetingTimeMinutes || 0, 'minute');
  const ofVariableDuration = dateSlots.some(({ofVariableDuration}) => ofVariableDuration);
  const estimatedDriftHours = dateSlots.reduce((soFar, {estimatedDriftHours = 0}) => soFar + estimatedDriftHours, 0);
  return {enrollmentDeadline, meetingTime, ofVariableDuration, estimatedDriftHours};
};

export default function missionDatesPlugin<TSchema extends MissionSchema>(model: Model<TSchema>) {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date', required: true},
    endsAt: {bsonType: 'date', required: true},
    dayCount: {bsonType: 'int', required: true},
    hourCount: {bsonType: 'double', required: true},
    ofVariableDuration: {bsonType: 'bool', required: true},
    estimatedDriftHours: {bsonType: 'double', required: true},
    enrollmentDeadline: {bsonType: 'date', required: true},
    meetingTime: {bsonType: 'date', required: true}
  });

  model.pre('insert', async (insert: TSchema) => {
    const {
      dateSlots,
      enrollmentDeadlineHours = MISSION_DEFAULTS.enrollmentDeadlineHours,
      meetingTimeMinutes = MISSION_DEFAULTS.meetingTimeMinutes
    } = insert;
    const {startsAt, endsAt, dayCount, hourCount} = reduceDateSlotsDetails(dateSlots);
    const {enrollmentDeadline, meetingTime, ofVariableDuration, estimatedDriftHours} = reduceOtherVirtuals({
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
      enrollmentDeadline,
      meetingTime,
      ofVariableDuration,
      estimatedDriftHours
    });
  });

  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.dateSlots) {
      const {dateSlots, enrollmentDeadlineHours, meetingTimeMinutes} = update.$set;
      const {startsAt, endsAt, dayCount, hourCount} = reduceDateSlotsDetails(dateSlots);
      assert(!isUndefined(enrollmentDeadlineHours), 'Required "enrollmentDeadlineHours" field when updating dateSlots');
      assert(!isUndefined(meetingTimeMinutes), 'Required "meetingTimeMinutes" field when updating dateSlots');
      const {enrollmentDeadline, meetingTime, ofVariableDuration, estimatedDriftHours} = reduceOtherVirtuals({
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
        enrollmentDeadline,
        meetingTime,
        ofVariableDuration,
        estimatedDriftHours
      });
    }
  });
}
