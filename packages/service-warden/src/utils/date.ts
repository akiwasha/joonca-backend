import {DateLike} from '@joonca/typings';
import dayjs from 'dayjs';

export const getStartOfDay = (date = new Date()) => {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

export const convertToParisTime = (dateString: DateLike) => {
  const dateUTC = new Date(dateString);
  const result = dayjs(dateUTC).format('YYYY-MM-DDTHH:mm:ss.SSS[Z]');
  return result;
};

export const asDate = (maybeDate: DateLike): Date => (maybeDate instanceof Date ? maybeDate : new Date(maybeDate));
