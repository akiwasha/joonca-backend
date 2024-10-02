import {DateLike} from '@joonca/typings';
import dayjs from 'dayjs';

export const isValidDate = (date: Date): date is Date => date instanceof Date && !isNaN(date.getTime());

export const getStartOfDay = (date = new Date()) => {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

export const convertToParisTime = (dateString: DateLike) => {
  const dateUTC = new Date(dateString);
  const result = dayjs(dateUTC).format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
  return result;
};

export const asDate = (maybeDate: DateLike): Date => (maybeDate instanceof Date ? maybeDate : new Date(maybeDate));

export const addHours = (date: Date, hours: number) => {
  var copiedDate = new Date(date.getTime()); // Create a copy of the original date object
  copiedDate.setHours(copiedDate.getHours() + hours); // Add specified number of hours to the copied date object
  return copiedDate;
};

export const getTime = (maybeDate: DateLike): number => asDate(maybeDate).getTime();

export const getMinutes = (maybeDate: DateLike): number => getTime(maybeDate) / 6e4;
