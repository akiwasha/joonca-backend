export const registerPayload = {
  mission: {
    designation: '16066',
    educationLevel: 'L6',
    experienceLevel: 'A1',
    hasFlexibleHours: false,
    hasMultipleDates: false,
    headCount: 4,
    languageLevels: {
      fr: 'B1',
      ar: 'A2'
    },
    place: {
      id: 'address.1273440539239302',
      name: 'Restaurant Mastino',
      address: '15 Rue Dieu, 75010 Paris, France',
      streetNumber: '15',
      route: 'Rue Dieu',
      postalCode: '75010',
      locality: 'Paris',
      country: 'France',
      location: {
        type: 'Point',
        coordinates: [2.36485, 48.870556]
      },
      provider: 'mapbox'
    },
    placePrivacy: 'private',
    positionDetails: 'Détails du poste',
    salary: 10.15,
    salaryType: 'hourly',
    dateSlots: [
      {
        startDate: '2020-10-30T00:00:00.000Z',
        endDate: '2020-10-30T00:00:00.000Z',
        startTime: '1970-01-01T22:00:00.000Z',
        endTime: '1970-01-01T23:00:00.000Z'
      },
      {
        startDate: '2020-10-30T00:00:00.000Z',
        endDate: '2020-10-30T00:00:00.000Z',
        startTime: '1970-01-01T23:30:00.000Z',
        endTime: '1970-01-01T01:45:00.000Z'
      }
    ]
  },
  user: {
    firstName: 'Olivier',
    lastName: 'Louvignes',
    email: 'client@mgcrea.io',
    password: 'foobarbaz'
  },
  organization: {
    name: 'Magenta Creations',
    legal: {
      number: '51255026000016'
    },
    description: "Description de l'entreprise"
  }
};

export const createMissionPayload = {
  headCount: 4,
  designation: '16066',
  salaryType: 'hourly',
  salary: 10.15,
  positionDetails: 'Le travail d’inventoriste est principalement constitué du comptage des marchandises.',
  hasMultipleDates: false,
  weekDays: [1, 2, 3, 4, 5, 6],
  hasFlexibleHours: false,
  meetingTimeMinutes: 15,
  scheduleDetails: "Merci de vous présenter 15 minutes avant l'heure de début de la mission.",
  placePrivacy: 'private',
  place: {
    id: 'address.4739002002532804',
    name: 'Restaurant Mastino',
    address: '125 Rue De Turenne, 75003 Paris, France',
    streetNumber: '125',
    route: 'Rue De Turenne',
    postalCode: '75003',
    locality: 'Paris',
    country: 'France',
    location: {type: 'Point', coordinates: [2.36458, 48.863868]},
    provider: 'mapbox'
  },
  placeDetails: "Merci de vous présenter à l'arrière de batiment au niveau du service livraison.",
  educationLevel: 'L6',
  experienceLevel: 'A1',
  languageLevels: {
    fr: 'B1',
    en: 'A1'
  },
  internalTitle: 'Titre 1',
  internalReference: 'Référence 1',
  supportEmail: 'foo@bar.com',
  supportPhoneNumber: '0123456789',
  internalDetails: 'Mission test.',
  publicDetails: "Une tenue correcte et adaptée est exigée pendant toute la durée de l'inventaire.",
  privateDetails: "Tout mauvais comportement sera suivi d'une exclusion définitive de l'inventaire.",
  dateSlots: [
    {
      startDate: '2020-10-31T00:00:00.000Z',
      endDate: '2020-10-31T00:00:00.000Z',
      startTime: '1970-01-01T08:00:00.000Z',
      endTime: '1970-01-01T12:00:00.000Z'
    }
  ]
};

export const createMissionWithMultipleDatesPayload = {
  headCount: 4,
  designation: '16066',
  salaryType: 'hourly',
  salary: 10.15,
  positionDetails: 'Le travail d’inventoriste est principalement constitué du comptage des marchandises.',
  hasMultipleDates: false,
  weekDays: [1, 2, 3, 4, 5, 6],
  hasFlexibleHours: false,
  meetingTimeMinutes: 15,
  scheduleDetails: "Merci de vous présenter 15 minutes avant l'heure de début de la mission.",
  placePrivacy: 'private',
  place: {
    id: 'address.4739002002532804',
    name: 'Restaurant Mastino',
    address: '125 Rue De Turenne, 75003 Paris, France',
    streetNumber: '125',
    route: 'Rue De Turenne',
    postalCode: '75003',
    locality: 'Paris',
    country: 'France',
    location: {type: 'Point', coordinates: [2.36458, 48.863868]},
    provider: 'mapbox'
  },
  placeDetails: "Merci de vous présenter à l'arrière de batiment au niveau du service livraison.",
  educationLevel: 'L6',
  experienceLevel: 'A1',
  languageLevels: {
    fr: 'B1',
    en: 'A1'
  },
  internalTitle: 'Titre 1',
  internalReference: 'Référence 1',
  supportEmail: 'foo@bar.com',
  supportPhoneNumber: '0123456789',
  internalDetails: 'Mission test.',
  publicDetails: "Une tenue correcte et adaptée est exigée pendant toute la durée de l'inventaire.",
  privateDetails: "Tout mauvais comportement sera suivi d'une exclusion définitive de l'inventaire.",
  dateSlots: [
    {
      startDate: '2020-10-31T00:00:00.000Z',
      endDate: '2020-10-31T00:00:00.000Z',
      startTime: '1970-01-01T08:00:00.000Z',
      endTime: '1970-01-01T12:00:00.000Z'
    },
    {
      startDate: '2020-11-02T00:00:00.000Z',
      endDate: '2020-11-04T00:00:00.000Z',
      startTime: '1970-01-01T12:00:00.000Z',
      endTime: '1970-01-01T16:00:00.000Z'
    }
  ]
};

export const client_someClient = {
  user: null,
  organization: null,
  nationality: 'fr',
  gender: 'female'
};
