import assert from 'assert';
import client from '../../../service-warden/src/api/sirene/client';
import {URLSearchParams} from 'url';
import categoriesJuridiques from '../assets/categoriesJuridiques.json';

export const UNKNOWN_LEGAL_FORM_ERROR = 'UNKNOWN_LEGAL_FORM';

export type InseeApiResponse = {
  header: {
    statut: number;
    message: string;
    total: number;
    debut: number;
    nombre: number;
  };
};

export type InseeSiretResponse = InseeApiResponse & {
  etablissements: {
    siret: string;
    etablissementSiege: boolean;
    uniteLegale: {
      etatAdministratifUniteLegale: 'A' | 'C'; //Active ou Cessée
      categorieJuridiqueUniteLegale: string;
      denominationUniteLegale: string;
    };
    periodesEtablissement: {
      dateFin: string | null;
      dateDebut: string;
      etatAdministratifEtablissement: 'A' | 'F'; //Actif ou Fermé
      activitePrincipaleEtablissement: string;
    }[];
  }[];
};

export const inseeSiretResponseFixture: InseeSiretResponse = {
  header: {
    statut: 200,
    message: 'OK',
    total: 7,
    debut: 0,
    nombre: 7
  },
  etablissements: [
    {
      siret: '50000562400258',
      etablissementSiege: false,
      uniteLegale: {
        etatAdministratifUniteLegale: 'C',
        categorieJuridiqueUniteLegale: '5710',
        denominationUniteLegale: 'IVALIS FRANCE'
      },
      periodesEtablissement: [
        {
          dateFin: null,
          dateDebut: '2022-05-31',
          etatAdministratifEtablissement: 'F',
          activitePrincipaleEtablissement: '82.99Z'
        },
        {
          dateFin: '2022-05-30',
          dateDebut: '2020-07-07',
          etatAdministratifEtablissement: 'A',
          activitePrincipaleEtablissement: '82.99Z'
        }
      ]
    }
  ]
};

type UnknownObject = Record<string, unknown>;
type QueryParams = UnknownObject;
const isString = (maybeString: unknown): maybeString is string => typeof maybeString === 'string';
const parseQueryParams = (queryParams: QueryParams): URLSearchParams =>
  new URLSearchParams(
    Object.keys(queryParams).map<[string, string]>((key) => {
      const value = queryParams[key];
      return [key, isString(value) ? value : JSON.stringify(value)];
    })
  );

export const getSiretDetails = async (siren: string): Promise<InseeSiretResponse> => {
  assert(siren);
  const {body} = await client.get<InseeSiretResponse>(
    `siret?q=siren:${siren}&champs=siret,etatAdministratifUniteLegale,etatAdministratifEtablissement,activitePrincipaleEtablissement,categorieJuridiqueUniteLegale,denominationUniteLegale,etablissementSiege&nombre=50`
  );
  return body;
};

export const matchLegalFormWithCode = (formCode: string) => {
  const data = categoriesJuridiques;
  const categorie = data.find((cat) => cat.Code === formCode);
  return categorie?.Libellé ?? UNKNOWN_LEGAL_FORM_ERROR;
};
