import {GESTION_MM_DOCUMENTSFOLDER_DRIVEID, REMOTE_CARREFOUR_FILE_PATH} from 'src/config/carrefour';
import {MSENTRA_CLIENT_ID, MSENTRA_CLIENT_SECRET, MSENTRA_TENANT_ID} from 'src/config/env';

const AAD_ENDPOINT = 'https://login.microsoftonline.com/';
const GRAPH_ENDPOINT = 'https://graph.microsoft.com/';

/**
 * Configuration object to be passed to MSAL instance on creation.
 * For a full list of MSAL Node configuration parameters, visit:
 * https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-node/docs/configuration.md
 */
export const msalConfig = {
  auth: {
    clientId: MSENTRA_CLIENT_ID,
    authority: AAD_ENDPOINT + MSENTRA_TENANT_ID,
    clientSecret: MSENTRA_CLIENT_SECRET
  }
};

/**
 * With client credentials flows permissions need to be granted in the portal by a tenant administrator.
 * The scope is always in the format '<resource-appId-uri>/.default'. For more, visit:
 * https://docs.microsoft.com/azure/active-directory/develop/v2-oauth2-client-creds-grant-flow
 */
export const tokenRequest = {
  scopes: [GRAPH_ENDPOINT + '.default'] // e.g. 'https://graph.microsoft.com/.default'
};

export const apiConfig = {
  // uri: GRAPH_ENDPOINT + `v1.0/drives/${documentsFolderDriveId}`, //Obtenir un lecteur par le biais de son ID
  // uri:
  //   GRAPH_ENDPOINT +
  //   `v1.0/drives/${documentsFolderDriveId}/root:/Projet Carrefour/Suivi Carrefour v1.35.xlsm`, //Obtenir l’élément driveItem
  // uri:
  //   GRAPH_ENDPOINT +
  //   `v1.0/drives/${documentsFolderDriveId}/root:/Projet Carrefour/DeleteMe.xlsx`, //Obtenir l’élément driveItem
  uri:
    GRAPH_ENDPOINT +
    `v1.0/drives/${GESTION_MM_DOCUMENTSFOLDER_DRIVEID}/root:/${REMOTE_CARREFOUR_FILE_PATH}??select=id,@microsoft.graph.downloadUrl` //Obtenir l’élément driveItem
};
