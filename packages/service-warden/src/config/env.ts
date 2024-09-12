import {resolve} from 'path';
import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_PROD: boolean = NODE_ENV === 'development';
export const USER_AGENT = `${PACKAGE_NAME}@${PACKAGE_VERSION}`;
export const FIXTURES_PATH: string = resolve(`${__dirname}../../../test/fixtures`);
export const JOONCA_API_ENDPOINT: string = process.env.JOONCA_API_ENDPOINT || 'http://joonca-release-api.joonca';
export const JOONCA_STORAGE_ENDPOINT: string =
  process.env.JOONCA_STORAGE_ENDPOINT || 'http://joonca-release-storage.joonca';
export const JOONCA_ADMIN_API_KEY: string = process.env.JOONCA_ADMIN_API_KEY || '';
export const {PUPPETEER_EXECUTABLE_PATH = ''} = process.env;

export const INSEE_API_ENDPOINT = 'https://api.insee.fr/entreprises/sirene';
export const INSEE_API_CONSUMER_KEY = 'Hcb00vg8aP1OobxphWfvJZdjlnYa';
export const INSEE_API_CONSUMER_SECRET = 'ojTm30F8MBfJXMxfQuUj8rlWcUEa';
export const INSEE_API_CONSUMER_ACCESS_TOKEN = '43072722-3006-38d8-95d5-3f9ec91e353f';
// curl -X GET --header 'Accept: application/json' --header 'Authorization: Bearer 43072722-3006-38d8-95d5-3f9ec91e353f' 'https://api.insee.fr/entreprises/sirene/V3.11/siren/538537051'
// curl -X GET --header 'Accept: application/json' --header 'Authorization: Bearer 43072722-3006-38d8-95d5-3f9ec91e353f' 'https://api.insee.fr/entreprises/sirene/V3.11/siret?q=siren:500005624&champs=siret,etatAdministratifUniteLegale,etatAdministratifEtablissement,activitePrincipaleEtablissement,categorieJuridiqueUniteLegale,denominationUniteLegale,etablissementSiege&nombre=50' | jq

export const PAPPERS_API_KEY = 'c6b825c71c9027cbd1b812f64b870c804cab5947923e72e8';
export const PAPPERS_API_ENDPOINT = `https://api.pappers.fr/v2`;
// curl -X GET --header 'Accept: application/json' 'https://api.pappers.fr/v2/entreprise?api_token=c6b825c71c9027cbd1b812f64b870c804cab5947923e72e8&siret=82107541300038'

export const MSENTRA_TENANT_ID: string = process.env.MSENTRA_TENANT_ID || '';
export const MSENTRA_CLIENT_ID: string = process.env.MSENTRA_CLIENT_ID || '';
export const MSENTRA_CLIENT_SECRET: string = process.env.MSENTRA_CLIENT_SECRET || '';
export const MSAAD_ENDPOINT: string = process.env.MSAAD_ENDPOINT || '';
export const MSGRAPH_ENDPOINT: string = process.env.MSGRAPH_ENDPOINT || '';
