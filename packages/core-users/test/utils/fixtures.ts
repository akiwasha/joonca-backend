export const user = {
  username: '+33612345678',
  password: 'MyPassw0rd!',
  role: 'worker'
};

export const organization_magenta = {
  name: 'Magenta',
  contactEmail: 'olivier@mgcrea.io',
  legal: {
    name: 'MAGENTA CREATIONS',
    form: 'SARL',
    number: '51255026000016',
    sector: '6201Z'
  },
  address: {
    firstLine: '8 Rue des Anciennes Granges',
    postalCode: '78860',
    locality: 'Saint Nom La Bretèche',
    country: 'FRA'
  }
};

export const worker_olouvignes = {
  user: '5c0ff1e4b87afe2021a84ce9',
  nationality: 'FRA',
  gender: 'male',
  experiences: [
    {
      category: 'M17',
      isUnderway: false,
      startDate: '2016-05-01T00:00:00.000Z',
      organization: 'Carlipa',
      designation: '15664',
      title: 'Ingénieur / Ingénieure de promotion des ventes',
      location: 'Saint Nom La Bretèche, France',
      summary:
        "Durant ce stage j'ai pu me former aux outils Microsoft Office.\nJ'ai aussi découvert le processus d'élaboration d'une offre produit.",
      endDate: '2016-09-01T00:00:00.000Z'
    }
  ],
  certificates: [
    {
      degree: 'MSG',
      field: 'Management',
      organization: 'EDHEC Business School',
      year: 2008,
      title: 'Management',
      location: 'Lille, France',
      summary:
        "Durant cette formation j'ai pu me former au Management.\nJ'ai aussi découvert le processus d'élaboration d'une offre produit."
    }
  ],
  licenses: {
    auto: 2008
  },
  languages: {
    fr: 'C2',
    en: 'C1'
  },
  qualities: ['7'],
  siren: '512550260',
  bankAccount: {}
};

export const user_fmarchal = {
  username: 'frederic.marchal@ivalisgroup.com',
  password: 'LNe3WpNP{Abceh9f',
  firstName: 'Frédéric',
  lastName: 'Marchal',
  email: 'frederic.marchal@ivalisgroup.com',
  phoneNumber: '+33612345678',
  role: 'admin',
  isVerified: true
};

export const worker = {
  nationality: 'FRA',
  gender: 'male'
};

export const file = {
  fileName: 'picture.jpg',
  key: 'workers/:_sid/picture.jpg',
  level: 'protected',
  mimeType: 'image/jpeg',
  originalFileName: 'portrait.jpg',
  size: 21590,
  status: 'pending'
};
