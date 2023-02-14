export const registrationIdentityPayload = {
  firstName: 'Olivier',
  lastName: 'Louvignes ',
  email: 'olouvignes@gmail.com'
};
export const registrationAvatarPayload = {
  avatar: 'protected/5d2515dd0e0a08223857f68b/.tmp/users/7975b2beeacf9f11266055ffb463a8fe/avatar.jpg'
};
export const registrationPersonalPayload = {
  gender: 'male',
  nationality: 'fr',
  birthDate: '1986-02-22T00:00:00.000Z'
};
export const registrationLicensesPayload = {
  licenses: {
    auto: 2009
  }
};
export const registrationHomePlacePayload = {
  homePlace: {
    name: '15 Rue Diderot, 78110 Le Vésinet, France',
    streetNumber: '15',
    route: 'Rue Diderot',
    postalCode: '78110',
    locality: 'Le Vésinet',
    country: 'France',
    location: {
      type: 'Point',
      coordinates: [2.125835, 48.897349]
    }
  }
};
export const registrationAvailableRegionsPayload = {
  availableRegions: ['FR-78', 'FR-75']
};
export const registrationAvailableSlotsPayload = {
  availableSlots: {
    mondayMorning: true,
    mondayAfternoon: true,
    mondayEvening: true,
    mondayNight: false,
    tuesdayMorning: true,
    tuesdayAfternoon: true,
    tuesdayEvening: true,
    tuesdayNight: false,
    wednesdayMorning: true,
    wednesdayAfternoon: true,
    wednesdayEvening: true,
    wednesdayNight: false,
    thursdayMorning: true,
    thursdayAfternoon: true,
    thursdayEvening: true,
    thursdayNight: false,
    fridayMorning: true,
    fridayAfternoon: true,
    fridayEvening: true,
    fridayNight: false,
    saturdayMorning: true,
    saturdayAfternoon: true,
    saturdayEvening: true,
    saturdayNight: false,
    sundayMorning: true,
    sundayAfternoon: true,
    sundayEvening: true,
    sundayNight: false
  }
};

export const registrationAcceptTermsPayload = {
  hasAcceptedPrivacy: true,
  hasAcceptedTerms: true
};

export const addExperiencePayload = {
  $push: {
    experiences: {
      isUnderway: false,
      endDate: '2006-09-01T00:00:00.000Z',
      organization: 'Carlipa',
      title: 'Adjoint / Adjointe au directeur / à la directrice marketing',
      location: 'Paris, France',
      summary: 'Description de mon experience',
      startDate: '2006-06-01T00:00:00.000Z'
    }
  }
};
export const addCertificatePayload = {
  $push: {
    certificates: {
      organization: 'EDHEC Business School',
      year: 2008,
      title: 'Master in Management',
      location: 'Lille, France',
      summary:
        "Durant cette formation j'ai pu me former au Management.J'ai aussi découvert le processus d'élaboration d'une offre produit."
    }
  }
};
export const addLanguagePayload = {
  $set: {'languages.en': 'C1'}
};
export const addLegalEntityPayload = {
  legalStatus: 'done',
  'legalEntity.number': '51255026000016',
  'legalEntity.form': 'AE'
};
export const addIdentityDocumentPayload = {
  'legalIdentity.document.type': 'residencePermit',
  'legalIdentity.document.recto':
    'private/5d25f4880e0a080e3457f68f/.tmp/users/d156f07796099e3ffe871af724f4a53b/identity.jpg',
  'legalIdentity.document.verso':
    'private/5d25f4880e0a080e3457f68f/.tmp/users/d156f07796099e3ffe871af724f4a53b/identity.jpg'
};

// @TODO properly extract
export const beforeOnboarding = {
  _id: '5cddf7e994df8029a5f4c9e8',
  _sid: 'LIUzpNNAL',
  gender: 'male',
  nationality: 'fr',
  birthDate: '1986-02-22T00:00:00.000Z',
  createdAt: '2019-07-09T22:35:47.848Z',
  updatedAt: '2019-07-09T22:35:51.205Z'
};

// Legacy

export const worker_updateProfile = {
  firstName: 'Olivier',
  lastName: 'Louvignes',
  gender: 'male',
  birthDate: '1986-02-22T00:00:00.000Z',
  nationality: 'fr',
  email: 'olouvignes@gmail.com'
};

export const worker_updateProfile_2 = {
  licenses: {auto: 2019}
};

export const worker_olouvignes = {
  user: null,
  gender: 'male',
  birthDate: '1986-02-22T00:00:00.000Z',
  nationality: 'fr',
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
      level: 'L1',
      // degree: 'MSG',
      // field: 'Management',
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
  bankAccount: {
    holder: 'Olivier Louvignes',
    iban: 'FR5310096000507695734824F36',
    bic: 'BOUSFRPPXXX'
  }
};
