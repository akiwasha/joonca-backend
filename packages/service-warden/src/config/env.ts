import {name, version} from '../../package.json';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const USER_AGENT: string = `${PACKAGE_NAME}@${PACKAGE_VERSION}`;
export const JOONCA_API_ENDPOINT: string = process.env.JOONCA_API_ENDPOINT || 'http://joonca-api';
export const JOONCA_ADMIN_API_KEY: string = process.env.JOONCA_ADMIN_API_KEY || '';

export const INSEE_API_ENDPOINT: string = 'https://api.insee.fr/entreprises/sirene/V3';
export const INSEE_API_CONSUMER_KEY: string = 'Hcb00vg8aP1OobxphWfvJZdjlnYa';
export const INSEE_API_CONSUMER_SECRET: string = 'ojTm30F8MBfJXMxfQuUj8rlWcUEa';
export const INSEE_API_CONSUMER_ACCESS_TOKEN: string = '43072722-3006-38d8-95d5-3f9ec91e353f';
// curl -X GET --header 'Accept: application/json' --header 'Authorization: Bearer 43072722-3006-38d8-95d5-3f9ec91e353f' 'https://api.insee.fr/entreprises/sirene/V3/siren/538537051'

/*
{
  "header": {
    "statut": 200,
    "message": "OK"
  },
  "uniteLegale": {
    "siren": "538537051",
    "statutDiffusionUniteLegale": "O",
    "dateCreationUniteLegale": "2011-12-17",
    "sigleUniteLegale": null,
    "sexeUniteLegale": "M",
    "prenom1UniteLegale": "JULIEN",
    "prenom2UniteLegale": "LO C",
    "prenom3UniteLegale": "MATHIEU",
    "prenom4UniteLegale": null,
    "prenomUsuelUniteLegale": "JULIEN",
    "pseudonymeUniteLegale": null,
    "identifiantAssociationUniteLegale": null,
    "trancheEffectifsUniteLegale": null,
    "anneeEffectifsUniteLegale": null,
    "dateDernierTraitementUniteLegale": "2017-05-20T04:05:34",
    "nombrePeriodesUniteLegale": 1,
    "categorieEntreprise": "PME",
    "anneeCategorieEntreprise": "2016",
    "periodesUniteLegale": [
      {
        "dateFin": null,
        "dateDebut": "2011-12-17",
        "etatAdministratifUniteLegale": "A",
        "changementEtatAdministratifUniteLegale": false,
        "nomUniteLegale": "HERPIN",
        "changementNomUniteLegale": false,
        "nomUsageUniteLegale": null,
        "changementNomUsageUniteLegale": false,
        "denominationUniteLegale": null,
        "changementDenominationUniteLegale": false,
        "denominationUsuelle1UniteLegale": null,
        "denominationUsuelle2UniteLegale": null,
        "denominationUsuelle3UniteLegale": null,
        "changementDenominationUsuelleUniteLegale": false,
        "categorieJuridiqueUniteLegale": "1000",
        "changementCategorieJuridiqueUniteLegale": false,
        "activitePrincipaleUniteLegale": "62.01Z",
        "nomenclatureActivitePrincipaleUniteLegale": "NAFRev2",
        "changementActivitePrincipaleUniteLegale": false,
        "nicSiegeUniteLegale": "00012",
        "changementNicSiegeUniteLegale": false,
        "economieSocialeSolidaireUniteLegale": null,
        "changementEconomieSocialeSolidaireUniteLegale": false,
        "caractereEmployeurUniteLegale": "N",
        "changementCaractereEmployeurUniteLegale": false
      }
    ]
  }
}

{
  "header": {
    "statut": 200,
    "message": "OK"
  },
  "uniteLegale": {
    "siren": "821361979",
    "statutDiffusionUniteLegale": "O",
    "dateCreationUniteLegale": "2016-07-02",
    "sigleUniteLegale": null,
    "sexeUniteLegale": "M",
    "prenom1UniteLegale": "RENAN",
    "prenom2UniteLegale": null,
    "prenom3UniteLegale": null,
    "prenom4UniteLegale": null,
    "prenomUsuelUniteLegale": "RENAN",
    "pseudonymeUniteLegale": null,
    "identifiantAssociationUniteLegale": null,
    "trancheEffectifsUniteLegale": null,
    "anneeEffectifsUniteLegale": null,
    "dateDernierTraitementUniteLegale": "2017-12-21T08:36:14",
    "nombrePeriodesUniteLegale": 4,
    "categorieEntreprise": "PME",
    "anneeCategorieEntreprise": "2016",
    "periodesUniteLegale": [
      {
        "dateFin": null,
        "dateDebut": "2017-12-14",
        "etatAdministratifUniteLegale": "A",
        "changementEtatAdministratifUniteLegale": false,
        "nomUniteLegale": "SAVIDAN",
        "changementNomUniteLegale": false,
        "nomUsageUniteLegale": null,
        "changementNomUsageUniteLegale": false,
        "denominationUniteLegale": null,
        "changementDenominationUniteLegale": false,
        "denominationUsuelle1UniteLegale": null,
        "denominationUsuelle2UniteLegale": null,
        "denominationUsuelle3UniteLegale": null,
        "changementDenominationUsuelleUniteLegale": false,
        "categorieJuridiqueUniteLegale": "1000",
        "changementCategorieJuridiqueUniteLegale": false,
        "activitePrincipaleUniteLegale": "62.01Z",
        "nomenclatureActivitePrincipaleUniteLegale": "NAFRev2",
        "changementActivitePrincipaleUniteLegale": false,
        "nicSiegeUniteLegale": "00023",
        "changementNicSiegeUniteLegale": true,
        "economieSocialeSolidaireUniteLegale": null,
        "changementEconomieSocialeSolidaireUniteLegale": false,
        "caractereEmployeurUniteLegale": "N",
        "changementCaractereEmployeurUniteLegale": false
      },
      {
        "dateFin": "2017-12-13",
        "dateDebut": "2017-08-07",
        "etatAdministratifUniteLegale": "A",
        "changementEtatAdministratifUniteLegale": true,
        "nomUniteLegale": "SAVIDAN",
        "changementNomUniteLegale": false,
        "nomUsageUniteLegale": null,
        "changementNomUsageUniteLegale": false,
        "denominationUniteLegale": null,
        "changementDenominationUniteLegale": false,
        "denominationUsuelle1UniteLegale": null,
        "denominationUsuelle2UniteLegale": null,
        "denominationUsuelle3UniteLegale": null,
        "changementDenominationUsuelleUniteLegale": false,
        "categorieJuridiqueUniteLegale": "1000",
        "changementCategorieJuridiqueUniteLegale": false,
        "activitePrincipaleUniteLegale": "62.01Z",
        "nomenclatureActivitePrincipaleUniteLegale": "NAFRev2",
        "changementActivitePrincipaleUniteLegale": false,
        "nicSiegeUniteLegale": "00015",
        "changementNicSiegeUniteLegale": false,
        "economieSocialeSolidaireUniteLegale": null,
        "changementEconomieSocialeSolidaireUniteLegale": false,
        "caractereEmployeurUniteLegale": "N",
        "changementCaractereEmployeurUniteLegale": false
      },
      {
        "dateFin": "2017-08-06",
        "dateDebut": "2017-04-20",
        "etatAdministratifUniteLegale": "C",
        "changementEtatAdministratifUniteLegale": true,
        "nomUniteLegale": "SAVIDAN",
        "changementNomUniteLegale": false,
        "nomUsageUniteLegale": null,
        "changementNomUsageUniteLegale": false,
        "denominationUniteLegale": null,
        "changementDenominationUniteLegale": false,
        "denominationUsuelle1UniteLegale": null,
        "denominationUsuelle2UniteLegale": null,
        "denominationUsuelle3UniteLegale": null,
        "changementDenominationUsuelleUniteLegale": false,
        "categorieJuridiqueUniteLegale": "1000",
        "changementCategorieJuridiqueUniteLegale": false,
        "activitePrincipaleUniteLegale": "62.01Z",
        "nomenclatureActivitePrincipaleUniteLegale": "NAFRev2",
        "changementActivitePrincipaleUniteLegale": false,
        "nicSiegeUniteLegale": "00015",
        "changementNicSiegeUniteLegale": false,
        "economieSocialeSolidaireUniteLegale": null,
        "changementEconomieSocialeSolidaireUniteLegale": false,
        "caractereEmployeurUniteLegale": "N",
        "changementCaractereEmployeurUniteLegale": false
      },
      {
        "dateFin": "2017-04-19",
        "dateDebut": "2016-07-02",
        "etatAdministratifUniteLegale": "A",
        "changementEtatAdministratifUniteLegale": false,
        "nomUniteLegale": "SAVIDAN",
        "changementNomUniteLegale": false,
        "nomUsageUniteLegale": null,
        "changementNomUsageUniteLegale": false,
        "denominationUniteLegale": null,
        "changementDenominationUniteLegale": false,
        "denominationUsuelle1UniteLegale": null,
        "denominationUsuelle2UniteLegale": null,
        "denominationUsuelle3UniteLegale": null,
        "changementDenominationUsuelleUniteLegale": false,
        "categorieJuridiqueUniteLegale": "1000",
        "changementCategorieJuridiqueUniteLegale": false,
        "activitePrincipaleUniteLegale": "62.01Z",
        "nomenclatureActivitePrincipaleUniteLegale": "NAFRev2",
        "changementActivitePrincipaleUniteLegale": false,
        "nicSiegeUniteLegale": "00015",
        "changementNicSiegeUniteLegale": false,
        "economieSocialeSolidaireUniteLegale": null,
        "changementEconomieSocialeSolidaireUniteLegale": false,
        "caractereEmployeurUniteLegale": "N",
        "changementCaractereEmployeurUniteLegale": false
      }
    ]
  }
}
*/
