import {createUTCDateOny, moveDate} from './../../../packages/core-missions/src/utils/date';

const todayDate = createUTCDateOny();

export const mission = {
  // Position
  headCount: 2,
  position: null,
  positionDetails: '',
  // - Experience
  experienceLevel: 'B1',
  educationLevel: 'L5',
  languageLevels: {fr: 'B1'},
  // - Salary
  salary: 9.9,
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
  // Places
  place: {
    name: '15 Rue Diderot, 93170 Bagnolet, France',
    streetNumber: '15',
    route: 'Rue Diderot',
    postalCode: '93170',
    locality: 'Bagnolet',
    country: 'France',
    location: {type: 'Point', coordinates: [2.416557, 48.874273]}
  },
  placeDetails: '',
  // Infos
  organization: null,
  internalReference: 'Mission',
  publicDetails:
    "Avec l'appui d'une équipe opérationnelle et sous la supervision de la D.A.F., vous aurez en charge les missions opérationnelles suivantes",
  contactNumber: '+33605222333'
};
