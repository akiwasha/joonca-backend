// Regular ivalis timesheet
const ivalisRegularTimesheet = {
  timesheet: {
    acronym: 'A15803',
    blacklisted: false,
    earlyDeparture: false,
    enrollmentId: 'a0R1l000001sOcxEAE',
    id: 'a0U1l000000jnRyEAI',
    level: 1,
    orderId: 'a0K1l000001xjnYEAQ',
    personId: '0031l00000DcG23AAF',
    role: 'CT',
    subsidiary: 'FRANCE',
    timestamp: '2019-06-25T19:38:20.000+0000',
    validated: false,
    workHours: {
      day: 5.99,
      night: 5.48,
      total: 11.47
    },
    workPeriods: [
      {
        end: '2019-04-30T23:14:00.000',
        start: '2019-04-30T18:10:00.000'
      },
      {
        end: '2019-05-01T05:56:00.000',
        start: '2019-04-30T23:31:00.000'
      }
    ]
  }
};

// Blacklisted ivalis enrollment update
const ivalisBlacklistedEnrollmentUpdate = {
  enrollment: {
    absence: {
      absent: true,
      comment: "Ne s'est pas réveillé"
    },
    acronym: 'A27639',
    additionalPerson: false,
    comment: '{"missionSid":"59qkZ_RFV","workerSid":"QDJQ-7iG6","enrollmentSid":"c9DXmnCYg"}',
    hourlyRate: 12.15,
    hourlyRateCurrency: 'EUR',
    id: 'a0R1l000001sQtyEAE',
    idExternal: 'c9DXmnCYg',
    level: 1,
    orderId: 'a0K1l000001xjnYEAQ',
    personId: '0031l00000DcFkyAAF',
    role: 'CT',
    status: 'confirmed',
    subsidiary: 'FRANCE',
    timestamp: '2019-06-25T13:36:19.000+0000'
  }
};

// Blacklisted ivalis timesheet
const ivalisBlacklistedTimesheet = {
  timesheet: {
    acronym: 'A15799',
    blacklisted: true,
    earlyDeparture: false,
    enrollmentId: 'a0R1l000001sRerEAE',
    id: 'a0U1l000000jnRvEAI',
    level: 1,
    orderId: 'a0K1l000001xjnYEAQ',
    personId: '0031l00000GCE12AAH',
    role: 'CT',
    subsidiary: 'FRANCE',
    timestamp: '2019-06-25T19:38:20.000+0000',
    validated: false,
    workHours: {
      day: 2.67,
      night: 0,
      total: 2.67
    },
    workPeriods: {
      end: '2019-04-30T21:15:00.000',
      start: '2019-04-30T18:35:00.000'
    }
  }
};
