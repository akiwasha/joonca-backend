import {Model} from '@mgcrea/mongozest';
import assert from 'assert';
import {DateSlot} from 'src/models/schemas';
import {FilterQuery, UpdateQuery} from 'mongodb';
import {MissionSchema} from '../mission';
import dayjs from 'dayjs';
// import createError from 'http-errors';

type DateLike = Date | string;

const isValidDate = (date: Date): date is Date => date instanceof Date && !isNaN(date.getTime());
const asDate = (maybeDate: DateLike): Date => (maybeDate instanceof Date ? maybeDate : new Date(maybeDate));
const asDateISOString = (maybeDate: DateLike): string => asDate(maybeDate).toISOString();
const getTime = (maybeDate: DateLike): number => asDate(maybeDate).getTime();
const getHours = (maybeDate: DateLike): number => getTime(maybeDate) / 36e5;
const moveDate = (maybeDate: DateLike, days: number): Date => new Date(getTime(maybeDate) + days * 864e5);
const combineDateTime = (maybeDate: DateLike, maybeTime: DateLike): Date =>
  new Date(`${asDateISOString(maybeDate).slice(0, 10)}T${asDateISOString(maybeTime).slice(11, 23)}Z`);

interface DateSlotDetails {
  startsAt: Date;
  endsAt: Date;
  dayCount: number;
  hourCount: number;
  enrollmentDeadline: Date;
  meetingTime: Date;
}

export interface MissionSchema {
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
      for (let t = getTime(startsAt); t <= getTime(endsAt); t += 864e5) {
        const date = new Date(t);
        if (weekDays.includes(date.getDay())) {
          soFar.dayCount += 1;
        }
      }
      soFar.hourCount += Math.ceil(
        endsNextDay ? 24 - getHours(startTime) + getHours(endTime) : getHours(endTime) - getHours(startTime)
      );
      return soFar;
    },
    {startsAt: undefined, endsAt: undefined, dayCount: 0, hourCount: 0}
  );
  // Checks
  assert(dateSlotsDetails.startsAt && isValidDate(dateSlotsDetails.startsAt));
  assert(dateSlotsDetails.endsAt && isValidDate(dateSlotsDetails.endsAt));
  return dateSlotsDetails as DateSlotDetails;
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
    const {dateSlots, enrollmentDeadlineHours, meetingTimeMinutes} = insert;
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
