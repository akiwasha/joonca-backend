import type {Invoice, ObjectId, Populated} from '@joonca/typings';

type Static<T> = {
  [P in keyof T]: T[P] extends ObjectId ? string : T[P];
};

export const invoice: Populated<Invoice> = {
  _id: '60e2dcd865327c4b3dc68277',
  _sid: 'dH8x1MfpI',
  enrollment: '60d99d6ef705fd78085fc919',
  mission: '60d45c52f705fd06a05fc903',
  organization: '5c4ac9bc0405f793cf059a65',
  position: '5c4212a9ddbc28dd66289f3b',
  user: '607060e63663e20027d01c18',
  worker: {
    _id: '6070614bf13c756cbcb90531',
    _sid: 'nH8gIQBLl',
    homePlace: {
      name: '92 Allée Des Acacias, 59151 Hamel, France',
      streetNumber: '92',
      route: 'Allée Des Acacias',
      postalCode: '59151',
      locality: 'Hamel',
      country: 'France',
      location: {
        type: 'Point',
        coordinates: [3.055882, 50.278052]
      }
    },
    providers: {
      ivalis: {
        id: '0030800002GlRLuAAN'
      }
    }
  },
  timesheet: '60e2d11a65327ce5c5c68274',
  status: 'submitted',
  number: '210705222683',
  date: '2021-07-05T00:00:00.000Z',
  amount: 63.98,
  amountExcludingTaxes: 63.98,
  taxPercent: 0,
  taxAmount: 0,
  periodStartsAt: '2021-07-01T20:40:00.000Z',
  periodEndsAt: '2021-07-01T23:40:00.000Z',
  description: 'Mission réalisée le 01/07/2021 comme Inventoriste à Marly-le-Roi (78160)',
  items: [
    {
      description: 'Inventoriste: heures de travail réalisées',
      quantity: 4.57,
      amount: 14,
      taxPercent: 0,
      totalAmount: 63.98,
      totalAmountIncludingTaxes: 63.98
    }
  ],
  data: {
    mission: {
      internalReference: 'id940132/1809464'
    },
    organization: {
      name: 'IVALIS',
      contactEmail: 'frederic@joonca.com',
      legal: {
        name: 'IVALIS FRANCE',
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
      firstName: 'Marc',
      lastName: 'Debevre'
    },
    worker: {
      bankAccount: {
        holder: 'Marc Debevre',
        iban: 'FR7640618803260004093808311',
        bic: 'BOUSFRPPXXX'
      },
      legalEntity: {
        number: '53923053200035'
      },
      homePlace: {
        name: '92 Allée Des Acacias, 59151 Hamel, France'
      }
    },
    locals: {
      formattedDate: '5 juillet 2021'
    }
  },
  createdBy: '5c6ee2069e30849e2332c70e',
  updatedBy: '5c6ee2069e30849e2332c70e',
  createdAt: '2021-07-05T10:20:08.750Z',
  updatedAt: '2021-07-05T10:20:09.667Z',
  provider: 'joonca',
  providerId: 'dH8x1MfpI',
  statusDate: '2021-07-05T10:20:08.751Z',
  statusRole: 'client',
  statusBy: '607060e63663e20027d01c18',
  statusHistory: [
    {
      status: 'submitted',
      role: 'client',
      date: '2021-07-05T10:20:08.751Z',
      user: '607060e63663e20027d01c18'
    }
  ],
  isDraft: false,
  isClosed: false,
  isPaid: false,
  file: 'private/607060e63663e20027d01c18/invoices/invoice_dH8x1MfpI.pdf?t=1625480409650'
};
