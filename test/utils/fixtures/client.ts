export const registerPayload = {
  mission: {
    headCount: 3,
    designation: '16066',
    salaryType: 'hourly',
    salary: 10.15,
    basicActivities: ['123330'],
    specificActivities: ['114765'],
    datesType: 'single',
    dates: '2020-07-07T00:00:00.000Z',
    hoursType: 'precise',
    hours: [[52200000, 55800000]],
    location: {
      id: 'address.5245756904127988',
      type: 'Feature',
      place_type: ['address'],
      relevance: 1,
      properties: {
        accuracy: 'point'
      },
      'text_fr-FR': 'Rue Aux Ours',
      'place_name_fr-FR': '15 Rue Aux Ours, 75003 Paris, France',
      text: 'Rue Aux Ours',
      place_name: '15 Rue Aux Ours, 75003 Paris, France',
      center: [2.351715, 48.863086],
      geometry: {
        type: 'Point',
        coordinates: [2.351715, 48.863086]
      },
      address: '15',
      context: [
        {
          id: 'neighborhood.15563757047421490',
          'text_fr-FR': 'Sainte-Avoie',
          text: 'Sainte-Avoie'
        },
        {
          id: 'locality.11872825160275200',
          wikidata: 'Q223140',
          'text_fr-FR': '3e arrondissement de Paris',
          'language_fr-FR': 'fr',
          text: '3e arrondissement de Paris',
          language: 'fr'
        },
        {
          id: 'postcode.11872825160389400',
          'text_fr-FR': '75003',
          text: '75003'
        },
        {
          id: 'place.14749210607497330',
          wikidata: 'Q90',
          short_code: 'FR-75',
          'text_fr-FR': 'Paris',
          'language_fr-FR': 'fr',
          text: 'Paris',
          language: 'fr'
        },
        {
          id: 'country.19008108158641660',
          short_code: 'fr',
          wikidata: 'Q142',
          'text_fr-FR': 'France',
          'language_fr-FR': 'fr',
          text: 'France',
          language: 'fr'
        }
      ]
    },
    educationLevel: 'L5',
    experienceLevel: 'A2',
    languageLevels: {
      fr: 'B1',
      en: 'A1'
    },
    extraLanguages: ['gf'],
    basicSkills: ['100016'],
    specificSkills: ['200073']
  },
  organization: {
    name: 'Acme',
    legal: {
      number: '12345678900007'
    },
    description: 'Acme presentation'
  },
  user: {
    firstName: 'Olivier',
    lastName: 'Louvignes',
    phoneNumber: '0605226225',
    email: 'client@mgcrea.io',
    password: 'foobarbaz'
  }
};

export const createMissionPayload = {
  headCount: 4,
  designation: '16066',
  salaryType: 'hourly',
  salary: 10.15,
  positionDetails: 'Le travail d’inventoriste est principalement constitué du comptage des marchandises.',
  hasMultipleDates: false,
  date: '2020-10-16T00:00:00.000Z',
  hasFlexibleHours: false,
  hours: [['1970-01-01T18:00:00.000Z', '1970-01-01T03:00:00.000Z']],
  meetingTimeMinutes: 15,
  scheduleDetails: "Merci de vous présenter 15 minutes avant l'heure de début de la mission.",
  placePrivacy: 'private',
  place: {
    id: 'address.5933951829223688',
    name: '15 Rue Des Quatre Fils, 75003 Paris, France',
    streetNumber: '15',
    route: 'Rue Des Quatre Fils',
    postalCode: '75003',
    locality: 'Paris',
    country: 'France',
    location: {
      type: 'Point',
      coordinates: [2.359055, 48.860787],
      interpolated: true
    },
    provider: 'mapbox'
  },
  placeDetails: "Merci de vous présenter à l'arrière de batiment au niveau du service livraison.",
  educationLevel: 'L6',
  experienceLevel: 'A1',
  languageLevels: {
    fr: 'B1',
    en: 'A1'
  },
  extraLanguages: ['it'],
  internalTitle: 'Titre 1',
  internalReference: 'Référence 1',
  supportEmail: 'foo@bar.com',
  supportPhoneNumber: '0123456789',
  internalDetails: 'Mission test.',
  publicDetails: "Une tenue correcte et adaptée est exigée pendant toute la durée de l'inventaire.",
  privateDetails: "Tout mauvais comportement sera suivi d'une exclusion définitive de l'inventaire."
};

export const createMissionWithMultipleDatesPayload = {
  values: {
    headCount: 4,
    designation: '16066',
    salaryType: 'hourly',
    salary: 10.15,
    positionDetails: 'Le travail d’inventoriste est principalement constitué du comptage des marchandises.',
    hasMultipleDates: true,
    date: '2020-10-16T00:00:00.000Z',
    dates: ['2020-10-13T00:00:00.000Z', '2020-10-22T00:00:00.000Z'],
    isNotEveryday: false,
    weekDays: [2, 3, 5, 6],
    hasFlexibleHours: false,
    hours: [['1970-01-01T18:00:00.000Z', '1970-01-01T03:00:00.000Z']],
    meetingTimeMinutes: 15,
    scheduleDetails: "Merci de vous présenter 15 minutes avant l'heure de début de la mission.",
    placePrivacy: 'private',
    place: {
      id: 'address.5933951829223688',
      name: '15 Rue Des Quatre Fils, 75003 Paris, France',
      streetNumber: '15',
      route: 'Rue Des Quatre Fils',
      postalCode: '75003',
      locality: 'Paris',
      country: 'France',
      location: {
        type: 'Point',
        coordinates: [2.359055, 48.860787],
        interpolated: true
      },
      provider: 'mapbox'
    },
    placeDetails: "Merci de vous présenter à l'arrière de batiment au niveau du service livraison.",
    educationLevel: 'L6',
    experienceLevel: 'A1',
    languageLevels: {
      fr: 'B1',
      en: 'A1'
    },
    extraLanguages: ['it'],
    internalTitle: 'Titre 1',
    internalReference: 'Référence 1',
    supportEmail: 'foo@bar.com',
    supportPhoneNumber: '0123456789',
    internalDetails: 'Mission test.',
    publicDetails: "Une tenue correcte et adaptée est exigée pendant toute la durée de l'inventaire.",
    privateDetails: "Tout mauvais comportement sera suivi d'une exclusion définitive de l'inventaire."
  }
};

export const client_someClient = {
  user: null,
  organization: null,
  nationality: 'fr',
  gender: 'female'
};
