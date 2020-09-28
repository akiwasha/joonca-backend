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

export const client_cmocquery = {
  user: null,
  organization: null,
  nationality: 'fr',
  gender: 'female'
};
