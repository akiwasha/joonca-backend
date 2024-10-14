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

export const isSecondDateOlder = async (firstDate: Date, secondDate?: Date): Promise<boolean> => {
  if (!secondDate) {
    // We assume that if latestVersionDateInDB is undefined, that means that there are nothing saved in the DB, so there is data to process
    return true;
  }
  return secondDate < firstDate;
};

export const moveDate = (maybeDate: DateLike, days: number): Date => new Date(getTime(maybeDate) + days * 864e5);

export const padTimeWithZero = (input: string): string => {
  // Extraire l'heure dans le format possible '12/17/24 8:30' ou '8:30'
  const time = input.includes(' ') ? input.split(' ')[1] : input;

  // Séparer les heures et les minutes
  const [hours, minutes] = time.split(':');

  // Si les heures ont un seul chiffre, ajouter un '0' devant
  const formattedHours = hours.length === 1 ? '0' + hours : hours;

  // Retourner l'heure formatée
  return `${formattedHours}:${minutes}`;
};
