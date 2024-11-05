import {
  Document,
  Enrollment,
  ExpenseItemStatusPluginProps,
  ExpenseReportStatusPluginProps,
  File,
  ForeignRef,
  Invoice,
  Mission,
  Organization,
  Position,
  User,
  Worker
} from '..';

export type ExpenseReport = Document &
  ExpenseReportStatusPluginProps & {
    mission: ForeignRef<Mission>;
    position: ForeignRef<Position>;
    enrollment: ForeignRef<Enrollment>;
    worker: ForeignRef<Worker>;
    user: ForeignRef<User>;
    organization: ForeignRef<Organization>;
    invoice?: ForeignRef<Invoice>;
    totalAmount: number;
    taxAmount: number;
    totalAmountIncludingTaxes: number;
    expenseItems?: ExpenseItem[];
  } & {carrefourData: CarrefourExpenseReportAdditionalDetails};

export type ExpenseItem = Required<Expense> &
  ExpenseItemStatusPluginProps & {
    _sid: string;
    attachedFile?: ForeignRef<File>;
    attachedFile2?: ForeignRef<File>;
    attachedFile3?: ForeignRef<File>;
  };

export type Expense = (
  | {
      label: string;
    }
  | {
      label: CategoricalExpenseLabel;
      isCategoricalExpense: true;
    }
) & {
  quantity: number;
  price: number;
  vatApplicable: boolean;
  taxPercent?: number;
  taxAmount?: number;
  totalAmount?: number;
  totalAmountIncludingTaxes?: number;
};

export type CategoricalExpense = {
  label: CategoricalExpenseLabel;
  isCategoricalExpense: true;
};

export type CarrefourExpenseReportAdditionalDetails = {
  sessionNumber?: string;
  itinerary?: string;
  kilometres?: number;
};

export type CategoricalExpenseLabel = TransportExpenseLabel | LodgingAndMealsExpenseLabel;

type TransportExpenseLabel =
  | 'carRental'
  | 'fuel'
  | 'mileageAllowance'
  | 'otherPublicTransport'
  | 'parking'
  | 'plane'
  | 'taxi'
  | 'toll'
  | 'train'
  | 'tunnel';
type LodgingAndMealsExpenseLabel = 'hotel' | 'breakfast' | 'lunch' | 'eveningMeal';

// the GET /expensereports/carrefour response's type
// This data is aimed to be retrieved and easily processed by a hosted Excel file
export type CarrefourExpenseReportItemsList = {
  Session: CarrefourExpenseReportAdditionalDetails['sessionNumber']; // -> sessionNumber
  'Votre nom ?': string; // ->LASTNAME + Firstname
  Date: Date;
  Magasin: string;
  Statut: 'Validé' | 'En cours de validation' | 'Refusé' | 'Statut inconnu';
  // Commentaire: string -> input comes from excel
  // Check Km: number -> calculated by Excel
  'Total Frais': ExpenseReport['totalAmountIncludingTaxes'];
  // 'Statut Session' string -> input comes from Excel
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
  Itineraire: CarrefourExpenseReportAdditionalDetails['itinerary'];
  Kilometres: CarrefourExpenseReportAdditionalDetails['kilometres'];
  'DOC Mappy': string; // attachedFile1 + attachedFile2 + attachedFile3
  // 'DOC Simulation': string; // attachedFile1 + attachedFile2 + attachedFile3 -> Does not exist in Joonca
  // Exemption: string -> does not exist in Joonca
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
  'ETAPE DE FORMATION CONCERNEE': string;
  url: string;
};
