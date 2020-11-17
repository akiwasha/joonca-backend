import assert from 'assert';
import client from './client';
import {URLSearchParams} from 'url';

export type InseeApiResponse = {
  header: {
    statut: number;
    message: string;
  };
};

export type InseeSirenResponse = InseeApiResponse & {
  uniteLegale: {
    siren: string;
    periodesUniteLegale: {
      dateFin: string | null;
      etatAdministratifUniteLegale: string;
      categorieJuridiqueUniteLegale: string;
      nomUniteLegale: string;
    }[];
  };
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

export const getSirenDetails = async (siren: string, queryParams: QueryParams = {}): Promise<InseeSirenResponse> => {
  assert(siren);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<InseeSirenResponse>(`siren/${siren}`, {searchParams});
  return body;
};
