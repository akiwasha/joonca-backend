import {
  CarrefourExpenseReportItemsList,
  CategoricalExpense,
  ExpenseItem,
  ExpenseReport,
  Mission,
  User
} from '@joonca/typings';
import {JOONCA_STORAGE_ENDPOINT} from 'src/config/env';

export const formatCategoricalExpenseItemsListResponse = (
  expenseReports: PopulatedExpenseReport[]
): CarrefourExpenseReportItemsList[] => {
  const response = [];
  for (const report of expenseReports) {
    response.push(prepareListData(report));
  }
  return response;
};

const prepareListData = (expenseReport: PopulatedExpenseReport): CarrefourExpenseReportItemsList => {
  return {
    Session: expenseReport.mission.missionCustomerData?.sessionNumber,
    'Votre nom ?': getWorkerFullName(expenseReport.user),
    Date: expenseReport.statusDate,
    Magasin: expenseReport.mission.locationApproximateDetails ?? '',
    Statut: getStatus(expenseReport),
    'Total Frais': expenseReport.totalAmountIncludingTaxes,
    Itineraire: expenseReport.carrefourData.itinerary,
    Kilometres: expenseReport.carrefourData.kilometres,
    'ETAPE DE FORMATION CONCERNEE': getTrainingStage(expenseReport.mission),
    ...getAmountsAndDocs(expenseReport),
    url: `https://app.joonca.com/expenseReports/${expenseReport._sid}/view`
  };
};

const getWorkerFullName = (user: User): string => {
  return `${user.lastName.toUpperCase()} ${
    user.firstName.charAt(0).toUpperCase() + user.firstName.slice(1).toLowerCase()
  }`;
};

const getStatus = (expenseReport: ExpenseReport) => {
  if (expenseReport.isApproved) {
    return 'Validé';
  }
  if (!expenseReport.isApproved && !expenseReport.isClosed) {
    return 'En cours de validation';
  }
  if (!expenseReport.isApproved && expenseReport.isClosed) {
    return 'Refusé';
  }
  return 'Statut inconnu';
};

const getTrainingStage = (mission: Mission) => {
  if (mission.positionDetails?.includes('Supply Chain')) {
    return 'SUPPLY CHAIN';
  }
  if (mission.positionDetails?.includes('J2')) {
    return 'J2';
  }
  if (mission.positionDetails?.includes('J1') && mission.positionDetails?.includes('MANAGERS')) {
    return 'J1 MANAGERS';
  }
  if (mission.positionDetails?.includes('J1') && mission.positionDetails?.includes('EMPLOYES')) {
    return 'J1 EMPLOYES';
  }
  return 'INCONNU';
};

const getAmountsAndDocs = (expenseReport: ExpenseReport): GetAmountsAndDocsResult => {
  const defaultValues: GetAmountsAndDocsResult = {
    'MONTANT Location de voiture': 0,
    'MONTANT Carburant': 0,
    'MONTANT IK': 0,
    'MONTANT Peage': 0,
    'MONTANT Avion': 0,
    'MONTANT Train': 0,
    'MONTANT Taxi Uber': 0,
    'MONTANT Hotel': 0,
    'MONTANT Petit-Dejeuner': 0,
    'MONTANT Repas midi': 0,
    'MONTANT Repas soir': 0,
    'MONTANT Parking': 0,
    'MONTANT Autres Transports en commun': 0,
    'MONTANT Tunnel': 0,
    'DOC Mappy': '',
    'DOC Location de voiture': '',
    'DOC Carburant': '',
    'DOC Peage': '',
    'DOC Avion Train': '',
    'DOC Taxi Uber': '',
    'DOC Hotel': '',
    'DOC Petit Dejeuner': '',
    'DOC Repas midi': '',
    'DOC Repas soir': '',
    'DOC Parking': '',
    'DOC Autres Transports en commun': '',
    'DOC Tunnel': ''
  };

  if (!expenseReport.expenseItems) {
    return defaultValues;
  }
  for (const expense of expenseReport.expenseItems as (CategoricalExpense & {
    totalAmountIncludingTaxes: number;
    attachedFile?: string;
    attachedFile2?: string;
    attachedFile3?: string;
  })[]) {
    switch (expense.label) {
      case 'carRental':
        defaultValues['MONTANT Location de voiture'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Location de voiture'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'fuel':
        defaultValues['MONTANT Carburant'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Carburant'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'mileageAllowance':
        defaultValues['MONTANT IK'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Mappy'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'otherPublicTransport':
        defaultValues['MONTANT Autres Transports en commun'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Autres Transports en commun'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'parking':
        defaultValues['MONTANT Parking'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Parking'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'plane':
        defaultValues['MONTANT Avion'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Avion Train'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'taxi':
        defaultValues['MONTANT Taxi Uber'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Taxi Uber'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'toll':
        defaultValues['MONTANT Peage'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Peage'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'train':
        defaultValues['MONTANT Train'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Avion Train'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'tunnel':
        defaultValues['MONTANT Tunnel'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Tunnel'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'hotel':
        defaultValues['MONTANT Hotel'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Hotel'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'breakfast':
        defaultValues['MONTANT Petit-Dejeuner'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Petit Dejeuner'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'lunch':
        defaultValues['MONTANT Repas midi'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Repas midi'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
      case 'eveningMeal':
        defaultValues['MONTANT Repas soir'] = expense.totalAmountIncludingTaxes;
        defaultValues['DOC Repas soir'] = concatenateAttachedFiles(expense as ExpenseItem);
        break;
    }
  }

  return defaultValues;
};

const concatenateAttachedFiles = (expense: ExpenseItem) => {
  const baseUrl = JOONCA_STORAGE_ENDPOINT + '/files/contents/';
  const files = [
    expense.attachedFile ? baseUrl + expense.attachedFile : undefined,
    expense.attachedFile2 ? baseUrl + expense.attachedFile2 : undefined,
    expense.attachedFile3 ? baseUrl + expense.attachedFile3 : undefined
  ].filter((fileName) => fileName !== undefined);
  return files.join(', ');
};

// Types
type PopulatedExpenseReport = ExpenseReport & {mission: Mission; user: User};
type GetAmountsAndDocsResult = {
  'MONTANT Location de voiture': number;
  'MONTANT Carburant': number;
  'MONTANT IK': number;
  'MONTANT Peage': number;
  'MONTANT Avion': number;
  'MONTANT Train': number;
  'MONTANT Taxi Uber': number;
  'MONTANT Hotel': number;
  'MONTANT Petit-Dejeuner': number;
  'MONTANT Repas midi': number;
  'MONTANT Repas soir': number;
  'MONTANT Parking': number;
  'MONTANT Autres Transports en commun': number;
  'MONTANT Tunnel': number;
  'DOC Mappy': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Location de voiture': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Carburant': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Peage': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Avion Train': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Taxi Uber': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Hotel': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Petit Dejeuner': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Repas midi': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Repas soir': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Parking': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Autres Transports en commun': string; // attachedFile1 + attachedFile2 + attachedFile3
  'DOC Tunnel': string; // attachedFile1 + attachedFile2 + attachedFile3
};
