import {ClientCredentialRequest, ConfidentialClientApplication} from '@azure/msal-node';
import {msalConfig} from './config';
import {IS_TEST} from '@joonca/utils-maps/src/config/env';

/**
 * Initialize a confidential client application. For more info, visit:
 * https://github.com/AzureAD/microsoft-authentication-library-for-js/blob/dev/lib/msal-node/docs/initialize-confidential-client-application.md
 */
const cca = !IS_TEST ? new ConfidentialClientApplication(msalConfig) : null;

/**
 * Acquires token with client credentials.
 * @param {object} tokenRequest
 */
export async function getMSGraphToken(tokenRequest: ClientCredentialRequest) {
  // export async function getToken(tokenRequest: UsernamePasswordRequest) {
  // return await cca.acquireTokenByUsernamePassword(tokenRequest);
  return await cca!.acquireTokenByClientCredential(tokenRequest);
}
