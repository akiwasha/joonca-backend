export const orderform = {
  enrollment: null,
  mission: null,
  organization: null,
  position: null,
  user: null,
  worker: null,
  amount: 100,
  amountExcludingTaxes: 100,
  data: {
    locals: {
      formattedDate: 'L'
    },
    mission: {internalReference: '1462319/863406'},
    organization: {
      name: 'IVALIS',
      contactEmail: 'olivier+ivalis@mgcrea.io',
      legal: {
        name: 'IVALIS',
        form: 'SA',
        number: '38150353100190',
        sector: '6420Z'
      },
      address: {
        firstLine: '60 Avenue du Centre',
        postalCode: '78180',
        locality: 'Montigny-le-Bretonneux',
        country: 'FRA'
      }
    },
    user: {
      firstName: 'John',
      lastName: 'Zero'
    },
    worker: {
      bankAccount: {holder: 'Olivier Louvignes', iban: 'FR7640618802600004000683093', bic: 'BOUSFRPPXXX'},
      legalEntity: {number: '51255026000016'}
    },
    enrollment: {
      isArchivedByWorker: false,
      isArchivedByClient: false,
      blames: [],
      wasFullfilled: true,
      wasBlacklisted: false,
      provider: 'ivalis',
      providerId: 'a0R1l000001QMaUEAW',
      status: 'confirmed',
      statusDate: '2019-05-24T15:38:52.796Z',
      statusHistory: [],
      isClosed: false
    }
  },
  date: '2022-07-13T00:00:00.000Z',
  description: 'Description',
  isClosed: false,
  isDraft: false,
  items: [
    {
      amount: 100,
      description: 'Description too',
      fullDescription: 'Full description',
      isDraft: false,
      quantity: 1,
      taxPercent: 0,
      taxAmount: 0,
      totalAmount: 100,
      totalAmountIncludingTaxes: 100
    }
  ],
  number: '2023-00001',
  periodEndsAt: '2022-07-16T00:00:00.000Z',
  periodStartsAt: '2022-07-15T00:00:00.000Z',
  provider: 'joonca',
  providerId: 'fooBarId',
  taxPercent: 0,
  taxAmount: 0,
  totalAmountIncludingTaxes: 100,
  vatCollector: false
};
