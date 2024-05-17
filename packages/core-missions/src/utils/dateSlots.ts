import {MissionDateSlot} from '@joonca/typings';
import {asDate, combineDateTime, getTime, isValidDate, moveDate} from './date';
import assert from 'assert';
import dayjs from 'dayjs';

export type DateSlotsDetails = {startsAt: Date; endsAt: Date; dayCount: number; hourCount: number; minuteCount: number};

export const calculateDateSlotsDetails = (dateSlots: MissionDateSlot[] = []): DateSlotsDetails => {
  assert(dateSlots.length > 0, 'The dateSlots array must not be empty');

  const dateSlotsDetails = dateSlots.reduce(
    (soFar, dateSlot) => {
      const {startDate, startTime, endDate, endTime, weekDays} = dateSlot;
      assert(startDate && startTime && endDate && endTime, 'Invalid schedule');
      const endsNextDay = dayjs(endTime).isAfter(dayjs(startTime), 'day');

      const startsAt = combineDateTime(startDate, startTime);
      const endsAt = combineDateTime(!endsNextDay ? endDate : moveDate(endDate, 1), endTime);

      if (!soFar.startsAt || getTime(startsAt) < getTime(soFar.startsAt)) {
        soFar.startsAt = asDate(startsAt);
      }
      if (!soFar.endsAt || getTime(endsAt) > getTime(soFar.endsAt)) {
        soFar.endsAt = asDate(endsAt);
      }

      //   const dayCount = soFar.dayCount + (slotEndsAt.getTime() - slotStartsAt.getTime()) / 864e5;
      const hourCount = soFar.hourCount + (endsAt.getTime() - startsAt.getTime()) / 36e5;
      const minuteCount = soFar.minuteCount + (endsAt.getTime() - startsAt.getTime()) / 6e4;
      return {startsAt: soFar.startsAt, endsAt: soFar.endsAt, hourCount, minuteCount};
    },
    {startsAt: undefined as unknown as Date, endsAt: undefined as unknown as Date, hourCount: 0, minuteCount: 0}
  );

  const uniqueDays = new Set<string>();

  dateSlots.forEach((slot) => {
    const startDate = new Date(slot.startDate);
    const endDate = new Date(slot.endDate);

    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      uniqueDays.add(date.toISOString().split('T')[0]);
    }
  });
  const dayCount = uniqueDays.size;

  // Checks
  assert(dateSlotsDetails.startsAt && isValidDate(dateSlotsDetails.startsAt), 'Invalid startsAt');
  assert(dateSlotsDetails.endsAt && isValidDate(dateSlotsDetails.endsAt), 'Invalid endsAt');
  return {
    startsAt: dateSlotsDetails.startsAt,
    endsAt: dateSlotsDetails.endsAt,
    hourCount: dateSlotsDetails.hourCount,
    minuteCount: dateSlotsDetails.minuteCount,
    dayCount
  };
};
