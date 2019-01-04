export const worker_createProfile = {
  firstName: 'Olivier',
  lastName: 'Louvignes',
  gender: 'male',
  birthDate: '1986-02-22T00:00:00.000Z',
  nationality: 'FR',
  email: 'olouvignes@gmail.com'
};

export const worker_updateProfile = {
  licenses: {auto: 2019}
};

export const worker_olouvignes = {
  user: null,
  nationality: 'FR',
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
