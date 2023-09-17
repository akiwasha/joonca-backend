import {createUTCDateOny, moveDate} from './../../../packages/core-missions/src/utils/date';

const todayDate = createUTCDateOny();

export const mission = {
  // Position
  headCount: 2,
  position: null,
  positionDetails: "Inventaire d'un corner dans un grand magasin",
  // - Experience
  experienceLevel: 'B1',
  educationLevel: 'L5',
  languageLevels: {fr: 'B1'},
  // - Salary
  salary: 10.15,
  salaryType: 'hourly',
  // Dates
  dateSlots: [
    {
      startDate: moveDate(todayDate, 7),
      endDate: moveDate(todayDate, 14),
      weekDays: [1, 2, 3, 4, 5, 6, 0],
      startTime: '1970-01-01T10:00:00.000Z',
      endTime: '1970-01-01T18:00:00.000Z'
    }
  ],
  scheduleDetails: '',
  enrollmentDeadlineHours: 2,
  meetingTimeMinutes: 15,
  // Places
  place: {
    name: '',
    address: '15 Rue Diderot, 93170 Bagnolet, France',
    streetNumber: '15',
    route: 'Rue Diderot',
    postalCode: '93170',
    locality: 'Bagnolet',
    country: 'France',
    location: {type: 'Point', coordinates: [2.416557, 48.874273]}
  },
  placeDetails: 'Se présenter au PC sécurité du BHV, petite porte de derrière',
  placePrivacy: 'private',
  // Infos
  organization: null,
  internalReference: '1462273',
  privateDetails: 'Parfum en cadeau si comptage rapide et précis',
  publicDetails: "Comptage de produits cosmétiques, s'abstenir si incommodé par les parfums",
  supportPhoneNumber: '+33612345678',
  supportEmail: 'help@joonca.com'
};

export const missionEndingNextDay = {
  ...mission,
  dateSlots: [
    {
      startDate: moveDate(todayDate, 7),
      endDate: moveDate(todayDate, 7),
      weekDays: [1, 2, 3, 4, 5, 6, 0],
      startTime: '1970-01-01T20:35:00.000Z',
      endTime: '1970-01-02T00:35:00.000Z'
    }
  ]
};
