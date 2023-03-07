export const invoice = {
  enrollment: null,
  mission: null,
  organization: null,
  position: null,
  user: null,
  worker: null,
  timesheet: null,
  number: '',
  date: '2019-07-13T00:00:00.000Z',
  amount: 79.58,
  amountExcludingTaxes: 79.58,
  taxPercent: 0,
  taxAmount: 0,
  totalAmountIncludingTaxes: 79.58,
  periodStartsAt: '2019-05-17T12:00:00.000Z',
  periodEndsAt: '2019-05-17T19:00:00.000Z',
  description: 'Mission réalisée du 17/05/2019 au 17/05/2019 comme Inventoriste',
  items: [
    {
      description: 'Inventoriste: heures de travail réalisées',
      quantity: 7.84,
      amount: 10.15,
      taxPercent: 0,
      taxAmount: 0,
      totalAmount: 79.58,
      totalAmountIncludingTaxes: 79.58
    }
  ],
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
    }
  },
  vatCollector: false,
};
