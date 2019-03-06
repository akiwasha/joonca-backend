import {Model} from '@mgcrea/mongozest';
import assert from 'assert';
import {DateSlot} from 'src/models/schemas';
import {FilterQuery, UpdateQuery} from 'mongodb';

type DateLike = Date | string;

const isValidDate = (date: Date): boolean => date instanceof Date && !isNaN(date.getTime());
const asDate = (maybeDate: DateLike): Date => (maybeDate instanceof Date ? maybeDate : new Date(maybeDate));
const asDateISOString = (maybeDate: DateLike): string => asDate(maybeDate).toISOString();
const getTime = (maybeDate: DateLike): number => asDate(maybeDate).getTime();
const getHours = (maybeDate: DateLike): number => getTime(maybeDate) / 36e5;
const moveDate = (maybeDate: DateLike, days: number): Date => new Date(getTime(maybeDate) + days * 864e5);
const combineDateTime = (maybeDate: DateLike, maybeTime: DateLike): Date =>
  new Date(`${asDateISOString(maybeDate).slice(0, 10)}T${asDateISOString(maybeTime).slice(11, 23)}Z`);

interface DateSlotDetails {
  startsAt?: Date;
  endsAt?: Date;
  dayCount: number;
  hourCount: number;
}
export const reduceDateSlotsDetails = (dateSlots: Array<DateSlot>) => {
  // @TODO use http://momentjs.com/timezone/docs/ for TZ !== server
  const dateSlotsDetails = dateSlots.reduce(
    (soFar: DateSlotDetails, dateSlot: DateSlot) => {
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
  return dateSlotsDetails;
};

export default function missionDatesPlugin<TSchema>(model: Model<TSchema>) {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date'},
    endsAt: {bsonType: 'date'},
    dayCount: {bsonType: 'int'},
    hourCount: {bsonType: 'int'}
  });

  model.pre('insert', async (insert: T) => {
    const {dateSlots} = insert;
    if (dateSlots) {
      const details = reduceDateSlotsDetails(dateSlots);
      Object.assign(insert, details);
    }
  });

  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.dateSlots) {
      const {dateSlots} = update.$set;
      const details = reduceDateSlotsDetails(dateSlots);
      Object.assign(update.$set, details);
    }
  });
}
