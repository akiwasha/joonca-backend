import {Model} from '@mgcrea/mongozest';
import assert from 'assert';

const moveISODate = (isoDate: string, days: number) =>
  new Date(new Date(isoDate).getTime() + days * 864e5).toISOString();

const getHours = (isoTime: string) => new Date(isoTime).getTime() / 36e5;

export const reduceDateSlotsDetails = (dateSlots: Array<any>) => {
  // @TODO use http://momentjs.com/timezone/docs/ for TZ !== server
  return dateSlots.reduce(
    (soFar, dateSlot) => {
      const {startDate, startTime, endDate, endTime, weekDays} = dateSlot;
      assert(startDate && startTime && endDate && endTime, 'Invalid schedule');

      const endsNextDay = new Date(endTime) <= new Date(startTime);
      // startsAt, endsAt extremums
      const startsAt = `${startDate.slice(0, 10)}T${startTime.slice(11, 23)}`;
      const endsAt = !endsNextDay
        ? `${endDate.slice(0, 10)}T${endTime.slice(11, 23)}Z`
        : `${moveISODate(endDate, 1).slice(0, 10)}T${endTime.slice(11, 23)}`;
      if (!soFar.startsAt || soFar.startsAt > startsAt) {
        soFar.startsAt = startsAt;
      }
      if (!soFar.endsAt || soFar.endsAt < endsAt) {
        soFar.endsAt = endsAt;
      }
      // counts
      for (let t = new Date(startDate).getTime(); t <= new Date(endDate).getTime(); t += 864e5) {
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
    {startsAt: null, endsAt: null, dayCount: 0, hourCount: 0}
  );
};

export default function missionDatesPlugin(model: Model) {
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

  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.dateSlots) {
      const {dateSlots} = update.$set;
      const details = reduceDateSlotsDetails(dateSlots);
      Object.assign(update.$set, details);
    }
  });
}
