export const timesheet_ivalis = {
  enrollment: null,
  orderForm: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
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
  blames: [],
  wasFullfilled: true,
  wasBlacklisted: false,
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ'
};

export const timesheet_submitted = {
  enrollment: null,
  orderForm: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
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
  blames: [],
  wasFullfilled: true,
  wasBlacklisted: false,
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ',
  status: 'submitted'
};

export const timesheet_validated = {
  enrollment: null,
  orderForm: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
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
  blames: [],
  wasFullfilled: true,
  wasBlacklisted: false,
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ',
  status: 'validated'
};

export const timesheet_corrected = {
  enrollment: null,
  orderForm: null,
  mission: null,
  position: null,
  organization: null,
  worker: null,
  user: null,
  isValidated: false,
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
  blames: [],
  wasFullfilled: true,
  wasBlacklisted: false,
  provider: 'ivalis',
  providerId: 'a0U1l000000i5oLEAQ',
  status: 'corrected'
};

export const timesheet_clientForm = {
  enrollment: 'n_9EoNq2',
  orderForm: 'foobar',
  wasFullfilled: true,
  wasBlacklisted: false,
  blames: ['wasLateArrival'],
  workPeriods: [
    {
      startDate: '2019-10-21T12:45:00Z',
      endDate: '2019-10-21T13:30:00Z'
    },
    {
      startDate: '2019-10-21T16:30:00Z',
      endDate: '2019-10-21T17:00:00Z'
    },
    {
      startDate: '2019-10-22T08:30:00Z',
      endDate: '2019-10-22T11:30:00Z'
    }
  ]
};
