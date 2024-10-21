import {Expense} from '@joonca/typings';

const translationMap: {[key: string]: string} = {
  breakfast: 'Petit déjeuner',
  lunch: 'Repas du midi',
  eveningMeal: 'Repas du soir',
  hotel: 'Hôtel',
  carRental: 'Location de voiture',
  fuel: 'Carburant',
  mileageAllowance: 'Indemnités kilométriques',
  otherPublicTransport: 'Autres transports en commun',
  parking: 'Parking',
  plane: 'Avion',
  taxi: 'Taxi',
  toll: 'Péage',
  train: 'Train',
  tunnel: 'Tunnel'
};

export const translateInvoiceExtraLinesLabels = (items: Expense[]): Expense[] => {
  return items.map((item) => ({
    ...item,
    label: translationMap[item.label] || item.label // Use the translation if available, otherwise keep the original
  }));
};
