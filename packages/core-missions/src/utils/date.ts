type DateLike = Date | string;

export const isValidDate = (date: Date): date is Date => date instanceof Date && !isNaN(date.getTime());

export const asDate = (maybeDate: DateLike): Date => (maybeDate instanceof Date ? maybeDate : new Date(maybeDate));

export const asDateISOString = (maybeDate: DateLike): string => asDate(maybeDate).toISOString();

export const getTime = (maybeDate: DateLike): number => asDate(maybeDate).getTime();

export const getHours = (maybeDate: DateLike): number => getTime(maybeDate) / 36e5;

export const getMinutes = (maybeDate: DateLike): number => getTime(maybeDate) / 6e4;

export const moveDate = (maybeDate: DateLike, days: number): Date => new Date(getTime(maybeDate) + days * 864e5);

export const combineDateTime = (maybeDate: DateLike, maybeTime: DateLike): Date =>
  new Date(`${asDateISOString(maybeDate).slice(0, 10)}T${asDateISOString(maybeTime).slice(11, 23)}Z`);

export const createUTCDate = (maybeDate?: string | number): Date => {
  const date = maybeDate ? new Date(maybeDate) : new Date();
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds()
    )
  );
};

export const createUTCDateOny = (maybeDate?: string | number): Date => {
  const date = maybeDate ? new Date(maybeDate) : new Date();
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

/*
const todayDate = moment()
  .utc()
  .startOf('day')
  .toDate();
const invalidDateSlots = [
  {
    startDate: moment(todayDate)
      .add(1, 'day')
      .toDate(),
    endDate: moment(todayDate)
      .add(8, 'day')
      .toDate(),
    weekDays: [1, 2, 3, 4, 5, 6, 0],
    startTime: '1970-01-01T10:00:00.000Z',
    endTime: '1970-01-01T18:00:00.000Z'
  }
];
*/
