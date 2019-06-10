export const timesheet_ivalis = {
  enrollment: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
  workHours: {
    day: 7.84,
    night: 0,
    total: 7.84
  },
  workPeriods: [
    {
      startDate: '2019-04-29T12:02:00.000Z',
      endDate: '2019-04-29T15:30:00.000Z'
    },
    {
      startDate: '2019-04-29T15:35:00.000Z',
      endDate: '2019-04-29T19:57:00.000Z'
    }
  ],
  workBlames: {
    wasLateArrival: false,
    wasEarlyDeparture: false,
    wasBlacklisted: false
  },
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ'
};

export const timesheet_created = {
  enrollment: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
  workHours: {
    day: 7.34,
    night: 0,
    total: 7.34
  },
  workPeriods: [
    {
      startDate: '2019-04-29T10:02:00.000Z',
      endDate: '2019-04-29T13:30:00.000Z'
    },
    {
      startDate: '2019-04-29T13:35:00.000Z',
      endDate: '2019-04-29T17:27:00.000Z'
    }
  ],
  workBlames: {
    wasLateArrival: false,
    wasEarlyDeparture: false,
    wasBlacklisted: false
  },
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ',
  status: 'created'
};

export const timesheet_validated = {
  enrollment: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
  workHours: {
    day: 7.34,
    night: 0,
    total: 7.34
  },
  workPeriods: [
    {
      startDate: '2019-04-29T10:02:00.000Z',
      endDate: '2019-04-29T13:30:00.000Z'
    },
    {
      startDate: '2019-04-29T13:35:00.000Z',
      endDate: '2019-04-29T17:27:00.000Z'
    }
  ],
  workBlames: {
    wasLateArrival: false,
    wasEarlyDeparture: false,
    wasBlacklisted: false
  },
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ',
  status: 'validated'
};

export const timesheet_corrected = {
  enrollment: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
  workHours: {
    day: 7.34,
    night: 0,
    total: 7.34
  },
  workPeriods: [
    {
      startDate: '2019-04-29T10:02:00.000Z',
      endDate: '2019-04-29T13:30:00.000Z'
    },
    {
      startDate: '2019-04-29T13:35:00.000Z',
      endDate: '2019-04-29T17:27:00.000Z'
    }
  ],
  correction: {
    workPeriods: [
      {
        startDate: '2019-04-29T10:02:00.000Z',
        endDate: '2019-04-29T13:30:00.000Z'
      },
      {
        startDate: '2019-04-29T13:35:00.000Z',
        endDate: '2019-04-29T17:28:00.000Z'
      }
    ],
    comment: 'foobar',
    status: 'pending',
    date: new Date()
  },
  workBlames: {
    wasLateArrival: false,
    wasEarlyDeparture: false,
    wasBlacklisted: false
  },
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ',
  status: 'corrected'
};
