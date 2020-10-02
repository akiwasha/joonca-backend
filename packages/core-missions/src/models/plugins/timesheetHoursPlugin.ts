import type {Model} from '@mongozest/core';
import assert from 'assert';
import {Decimal128 as Decimal} from 'mongodb';
import type {FilterQuery, UpdateQuery} from 'mongodb';
import type {Timesheet, TimesheetWorkPeriod} from '@joonca/typings';
import {asDate, getMinutes, getTime, isValidDate} from 'src/utils/date';

export type TimesheetHoursPluginProps = {
  startsAt: Date;
  endsAt: Date;
  hourCount: Decimal;
  minuteCount: number;
};

export const reduceWorkPeriodsDetails = (workPeriods: TimesheetWorkPeriod[]): TimesheetHoursPluginProps => {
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
  const hourCount = Decimal.fromString(`${minuteCount / 60}`);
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

export const timesheetHoursPlugin = <TSchema extends Timesheet>(model: Model<TSchema>): void => {
  model.addSchemaProperties({
    startsAt: {bsonType: 'date', required: true},
    endsAt: {bsonType: 'date', required: true},
    hourCount: {bsonType: 'decimal', required: true},
    minuteCount: {bsonType: 'int', required: true}
  });

  model.pre('insert', async (insert: TSchema) => {
    const {workPeriods} = insert;
    const {startsAt, endsAt, minuteCount, hourCount} = reduceWorkPeriodsDetails(workPeriods);

    Object.assign(insert, {
      startsAt,
      endsAt,
      minuteCount,
      hourCount
    });
  });

  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.workPeriods) {
      const {workPeriods} = update.$set;
      const {startsAt, endsAt, minuteCount, hourCount} = reduceWorkPeriodsDetails(workPeriods);
      Object.assign(update.$set, {
        startsAt,
        endsAt,
        minuteCount,
        hourCount
      });
    }
  });
};
