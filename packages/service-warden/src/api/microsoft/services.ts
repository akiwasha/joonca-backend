import {ClientCredentialRequest} from '@azure/msal-node';
import {callApi} from './fetch';
import {getMSGraphToken} from './client';
import {downloadFile} from 'src/utils';
import {apiConfig, tokenRequest} from './config';
import {LOCAL_CARREFOUR_FILE_DOWNLOAD_FOLDER, LOCAL_CARREFOUR_FILENAME} from 'src/config/carrefour';

export const connectToMicrosoftGraphAndDownloadExcelFile = async () => {
  const response = await processMSGraphAuthAndApiCall(tokenRequest);
  const data = JSON.parse(response as string);
  const downloadUrl = data['@microsoft.graph.downloadUrl'];
  await downloadFile(downloadUrl, {
    fileName: LOCAL_CARREFOUR_FILENAME,
    targetFolder: LOCAL_CARREFOUR_FILE_DOWNLOAD_FOLDER
  });
};

export const processMSGraphAuthAndApiCall = async (tokenRequest: ClientCredentialRequest) => {
  const authResponse = await getMSGraphToken(tokenRequest);

  if (!authResponse) {
    throw new Error('authResponse must not be null or undefined!');
  }

  if (!authResponse.accessToken) {
    throw new Error('No access token in auth response!');
  }

  const data = await callApi(apiConfig.uri, authResponse.accessToken);

  return data;
};
