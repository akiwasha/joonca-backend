import {Model} from '@mgcrea/mongozest';

export default function missionDatesPlugin(model: Model) {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date'},
    endsAt: {bsonType: 'date'}
  });

  const getDateSlotsBoundaries = (dateSlots: Array<any>) => {
    return dateSlots.reduce((soFar, dateSlot) => {
      const {startDate, startTime, endDate, endTime} = dateSlot;
      const startsAt = `${startDate.slice(0, 10)}T${startTime.slice(11, 23)}Z`;
      const endsAt = `${endDate.slice(0, 10)}T${endTime.slice(11, 23)}Z`;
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
