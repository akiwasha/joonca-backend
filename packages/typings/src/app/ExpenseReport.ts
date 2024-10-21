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
export type CategoricalExpenseItemsListResponse = {
  date?: Date;
  workerFullname?: string;
  carRentalAmount: number; // => MONTANT Location de voiture
  fuelAmount: number; // => MONTANT Carburant
  mileageAllowanceAmount: number; // => MONTANT IK
  itinerary: string; // => Itineraire (description de l'itineraire)
  kilometres: number; // => Kilometres (nombre de km)
  tollAmount: number; // => MONTANT Peage
  planeAmount: number; // => MONTANT Avion
  trainAmount: number; // => MONTANT Train
  taxiAmount: number; // => MONTANT Taxi
  hotelAmount: number; // => MONTANT Hotel
  breakfastAmount: number; //  => MONTANT Petit dejeuner
  lunchAmount: number; //  => MONTANT Repas midi
  eveningMealAmount: number; //  => MONTANT Repas soir
  parkingAmount: number; // => MONTANT Parking
  otherPublicTransportAmount: number; // => MONTANT Autres Transports en commun
  tunnelAmount: number; // => MONTANT Tunnel
  mappyDocuments: string[]; // => Doc Mappy
  simulationDocuments: string[]; // => Doc Simulation
  carRentalDocuments: string[]; // => Doc Location de voiture
  fuelDocuments: string[]; // => Doc Carburant
  tollDocuments: string[]; // => Doc Peage
  trainDocuments: string[]; // => Doc Avion Train
  planeDocuments: string[]; // => Doc Avion Train
  taxiDocuments: string[]; // => Doc Taxi Uber
  hotelDocuments: string[]; // => Doc Hotel
  breakfastDocuments: string[]; // => Doc Petit Dejeuner
  lunchDocuments: string[]; // => Doc Repas midi
  eveningMealDocuments: string[]; // => Doc Repas Soir
  parkingDocuments: string[]; // => Doc Parking
  otherPublicTransportDocuments: string[]; // => Doc Autres Transports en commun
  tunnelDocuments: string[]; // => Doc Tunnel
};
