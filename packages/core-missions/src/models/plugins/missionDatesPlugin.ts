import {Model} from '@mgcrea/mongozest';

const moveISODate = (isoDate: string, days: number) =>
  new Date(new Date(isoDate).getTime() + days * 864e5).toISOString();

export default function missionDatesPlugin(model: Model) {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date'},
    endsAt: {bsonType: 'date'}
  });

  const getDateSlotsBoundaries = (dateSlots: Array<any>) => {
    // @TODO use http://momentjs.com/timezone/docs/ for TZ !== server
    return dateSlots.reduce((soFar, dateSlot) => {
      const {startDate, startTime, endDate, endTime} = dateSlot;
      const endsNextDay = new Date(endTime) <= new Date(startTime);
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
      return soFar;
    }, {});
  };

  model.pre('insert', async (insert: T) => {
    const {dateSlots} = insert;
    if (dateSlots) {
      const {startsAt, endsAt} = getDateSlotsBoundaries(dateSlots);
      insert.startsAt = startsAt;
      insert.endsAt = endsAt;
    }
  });

  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.dateSlots) {
      const {dateSlots} = update.$set;
      const {startsAt, endsAt} = getDateSlotsBoundaries(dateSlots);
      update.$set.startsAt = startsAt;
      update.$set.endsAt = endsAt;
    }
  });
}
