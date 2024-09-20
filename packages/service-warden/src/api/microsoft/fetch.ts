import got, {OptionsOfTextResponseBody} from 'got';

/**
 * Calls the endpoint with authorization bearer token.
 * @param {string} endpoint
 * @param {string} accessToken
 */
export const callApi = async (endpoint: string, accessToken: string) => {
  const options: OptionsOfTextResponseBody = {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  };

  // console.log('request made to web API at: ' + new Date().toString());

  try {
    const response = await got.get(endpoint, options);
    return response.body;
  } catch (error) {
    console.log(error);
    return error;
  }
};
