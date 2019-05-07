import {Model} from '@mgcrea/mongozest';
import assert from 'assert';
import {DateSlot} from 'src/models/schemas';
import {FilterQuery, UpdateQuery} from 'mongodb';
import {MISSION_DEFAULTS, MissionSchema} from '../mission';
import dayjs from 'dayjs';
import {combineDateTime, moveDate, getTime, asDate, getHours, isValidDate} from 'src/utils/date';
// import createError from 'http-errors';

export interface MissionSchemaDatesProps {
  startsAt: Date;
  endsAt: Date;
  dayCount: number;
  hourCount: number;
  enrollmentDeadline: Date;
  meetingTime: Date;
}

export const reduceDateSlotsDetails = (dateSlots: Array<DateSlot>) => {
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
        if (weekDays.includes(date.getDay())) {
          slotDayCount += 1;
        }
      }

      const slotHourCount = Math.ceil(
        endsNextDay ? 24 - getHours(startTime) + getHours(endTime) : getHours(endTime) - getHours(startTime)
      );

      soFar.dayCount += slotDayCount;
      soFar.hourCount += slotDayCount * slotHourCount;

      return soFar;
    },
    {startsAt: undefined, endsAt: undefined, dayCount: 0, hourCount: 0}
  );
  // Checks
  assert(dateSlotsDetails.startsAt && isValidDate(dateSlotsDetails.startsAt));
  assert(dateSlotsDetails.endsAt && isValidDate(dateSlotsDetails.endsAt));
  return dateSlotsDetails as MissionSchemaDatesProps;
};

export default function missionDatesPlugin<TSchema extends MissionSchema>(model: Model<TSchema>) {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date', required: true},
    endsAt: {bsonType: 'date', required: true},
    dayCount: {bsonType: 'int', required: true},
    hourCount: {bsonType: 'int', required: true},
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
    const enrollmentDeadline = dayjs(startsAt)
      .subtract(enrollmentDeadlineHours, 'hour')
      .toDate();
    const meetingTime = dayjs(startsAt).subtract(meetingTimeMinutes, 'minute');
    Object.assign(insert, {startsAt, endsAt, dayCount, hourCount, enrollmentDeadline, meetingTime});
  });

  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.dateSlots) {
      const {dateSlots, enrollmentDeadlineHours, meetingTimeMinutes} = update.$set;
      const {startsAt, endsAt, dayCount, hourCount} = reduceDateSlotsDetails(dateSlots);
      const enrollmentDeadline = dayjs(startsAt)
        .subtract(enrollmentDeadlineHours, 'hour')
        .toDate();
      const meetingTime = dayjs(startsAt).subtract(meetingTimeMinutes, 'minute');
      Object.assign(update.$set, {startsAt, endsAt, dayCount, hourCount, enrollmentDeadline, meetingTime});
    }
  });
}
