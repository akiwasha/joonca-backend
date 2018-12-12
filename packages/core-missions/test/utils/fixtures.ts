export const user = {
  username: '+33612345678',
  password: '$2b$10$kIeeHuh7Az6lKSvUcnLAF.4llIhDhbWP3/adeqUY2ZDqOU6Fv.g/6', // MyPassw0rd!
  verificationAttempts: 0, // @todo defaults
  role: 'worker'
};

export const position = {
  name: 'Serveur / Serveuse',
  description:
    "Effectue le service au comptoir, en salle, en terrasse, de boissons chaudes ou froides selon la législation relative à la consommation d'alcools. Entretient la verrerie, les équipements du bar et les locaux selon les règles d'hygiène et la réglementation sur les Etablissements Recevant du Public (ERP).",
  category: 'N11',
  designation: '11682'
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

export const mission = {
  headCount: 2,
  position: null,
  // category: 'N11',
  // designation: '11682',
  experienceLevel: 'B1',
  educationDegree: 'BTS',
  languages: {fr: 'B1'},
  salary: 9.9,
  salaryType: 'hourly',
  dateSlots: [
    {
      startDate: '2018-11-08T00:00:00.000Z',
      endDate: '2018-11-14T00:00:00.000Z',
      weekDays: [1, 2, 3, 4, 5, 6, 0],
      startTime: '1970-01-01T10:00:00.000Z',
      endTime: '1970-01-01T18:00:00.000Z'
    }
  ],
  place: {
    name: '15 Rue Diderot, 93170 Bagnolet, France',
    streetNumber: '15',
    route: 'Rue Diderot',
    postalCode: '93170',
    locality: 'Bagnolet',
    country: 'France',
    location: {type: 'Point', coordinates: [2.416557, 48.874273]}
  },
  title: 'Mission',
  information:
    "Avec l'appui d'une équipe opérationnelle et sous la supervision de la D.A.F., vous aurez en charge les missions opérationnelles suivantes",
  contactNumber: '+33605222333'
};
