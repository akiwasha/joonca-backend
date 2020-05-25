export const registerPayload = {
  mission: {
    headCount: 5,
    designation: '16066',
    salaryType: 'hourly',
    salary: 10.15,
    basicActivities: ['102068', '124543'],
    specificActivities: ['121060', '104227', '125971'],
    datesType: 'multiple',
    dates: ['2020-03-19T00:00:00.000Z', '2020-04-14T00:00:00.000Z'],
    weekDaysType: 'somedays',
    weekDays: [1, 2, 3, 4, 5],
    hoursType: 'precise',
    hours: [
      [35100000, 45900000],
      [49500000, 63900000]
    ],
    location: {
      id: 'address.853090824',
      type: 'Feature',
      place_type: ['address'],
      relevance: 1,
      properties: {accuracy: 'point'},
      'text_fr-FR': 'Rue Simon Le Franc',
      'place_name_fr-FR': '14 Rue Simon Le Franc, 75004 Paris, France',
      text: 'Rue Simon Le Franc',
      place_name: '14 Rue Simon Le Franc, 75004 Paris, France',
      center: [2.353133, 48.86033],
      geometry: {type: 'Point', coordinates: [2.353133, 48.86033]},
      address: '14',
      context: [
        {
          id: 'neighborhood.10168999216602850',
          wikidata: 'Q3413122',
          'text_fr-FR': 'Saint-Merri',
          'language_fr-FR': 'fr',
          text: 'Saint-Merri',
          language: 'fr'
        },
        {
          id: 'locality.7945232714755941',
          wikidata: 'Q230127',
          'text_fr-FR': '4e arrondissement de Paris',
          'language_fr-FR': 'fr',
          text: '4e arrondissement de Paris',
          language: 'fr'
        },
        {id: 'postcode.11392507906176320', 'text_fr-FR': '75004', text: '75004'},
        {
          id: 'place.12421817726497330',
          short_code: 'FR-75',
          wikidata: 'Q90',
          'text_fr-FR': 'Paris',
          'language_fr-FR': 'fr',
          text: 'Paris',
          language: 'fr'
        },
        {
          id: 'country.9865485196641660',
          short_code: 'fr',
          wikidata: 'Q142',
          'text_fr-FR': 'France',
          'language_fr-FR': 'fr',
          text: 'France',
          language: 'fr'
        }
      ]
    },
    educationLevel: 'L4',
    experienceLevel: 'B1',
    languageLevels: {fr: 'B1', en: 'A2'},
    extraLanguages: ['de'],
    basicSkills: ['100086'],
    specificSkills: []
  },
  organization: {name: 'Magenta', legal: {number: '51255026000016'}, description: 'Création de logiciels'},
  user: {
    firstName: 'Olivier',
    lastName: 'Louvignes',
    phoneNumber: '+33605226225',
    email: 'client@mgcrea.io',
    password: 'foobarbaz'
  }
};
