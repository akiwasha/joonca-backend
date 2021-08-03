export type IvalisErpDate = `${number}-${number}-${number}`; // "0001-01-01"
export type IvalisErpDecimal = `${number}`;

export type IvalisErpVendor = {
  Name: string;
  Address: string;
  Address2: string;
  City: string;
  PostCode: string;
  County: string;
  CountryRegionCode: string;
  SirenNo: string;
  VATRegistrationNo: string;
};

export type IvalisEprVendorBankAccount = {
  RIB: string;
  IBAN: string;
  SwiftCode: string;
};

export type IvalisEprLines = {
  Type: '0';
  No: `0_${number}`;
  Quantity: IvalisErpDecimal;
  Description: string;
  VATIdentifier: 'EXO';
  UnitCost: IvalisErpDecimal;
};

export type IvalisEprDocument = {
  Type: '0';
  No: string;
  JooncaID: string;
  DocumentDate: IvalisErpDate;
  JobNo: string;
  PostingDescription: string;
  ReferenceID: string;
  PaymentTerms: 'CPT';
  // IvalisResourceNo: string;
  VendorJooncaID: string;
  Vendor: IvalisErpVendor;
  VendorBankAccount: IvalisEprVendorBankAccount;
  Lines: {Line: IvalisEprLines[]};
};

export const documentFixture: IvalisEprDocument = {
  Type: '0',
  No: '201208107200',
  JooncaID: 'NEYVhT7WG',
  DocumentDate: '2020-12-08',
  JobNo: 'a0K0800000fHeI3EAK',
  PostingDescription: 'string',
  ReferenceID: 'id907376/1710616',
  PaymentTerms: 'CPT',
  IvalisResourceNo: 'string',
  Vendor: {
    Name: 'Surya Kudikala',
    Address: '41 Rue Auguste Blanqui',
    Address2: '',
    City: 'Choisy-le-Roi',
    PostCode: '94600',
    County: 'France',
    CountryRegionCode: 'FR',
    SirenNo: '84316781800023',
    VATRegistrationNo: ''
  },
  VendorBankAccount: {
    RIB: 'FR7610278061630002045830165'.substr(4),
    IBAN: 'FR7610278061630002045830165',
    SwiftCode: 'CMCIFR2A'
  },
  Lines: {
    Line: [
      {
        Type: '0',
        No: '0_0001',
        Quantity: '1.8',
        Description: 'Inventoriste: heures de travail réalisées',
        VATIdentifier: 'EXO',
        UnitCost: '14'
      }
    ]
  }
};

// Caption	Data Type	Length	Obligatoire	Option String	Commentaire JOONCA
// JooncaID	Joonca ID	Integer		TRUE		Id de Facture JOONCA
// Document No.	N° de pièce	Code	20	TRUE		N° de Facture ou Avoir
// Document Type	Type de document 	Option		TRUE	Invoice , Credit Mémo	Facture ou Avoir
// Document Date	Date de document	Date		TRUE		Date de pièce / Format JJ/MM/AAAA
// Job No	N° de projet	Code	20	TRUE		Numéro de projet Matrix (Project IDVALIS)
// Description	Description	Text	50	TRUE		Description " Mission réalisation le 06/01/2021 comme inventoriste à HERBLAY"
// Référence	Référence ID	Text	50	TRUE		"ID 916625/17222210"
// Amount exclude VAT	Montant HT	Decimal		TRUE		en EURO (en valeur Absolue)
// Amount inculde VAT	Montant TTC	Décimal		TRUE		en EURO (en valeur Absolue)
// Amount VAT	Montant TVA	Décimal		TRUE		en EURO (en valeur Absolue)
// ID ressource IVALIS	Code ressource IVALIS	Code	20	TRUE		Référence MATRICE IDVALIS (employé)
