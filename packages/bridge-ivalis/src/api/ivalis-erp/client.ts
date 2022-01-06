import soap, {createClientAsync, NTLMSecurity} from 'soap';
import httpntlm from 'httpntlm';
import {resolve} from 'path';
import {promisify} from 'util';
import {readFile, writeFile} from 'fs/promises';
import {IS_PROD} from 'src/config/env';

const httpntlmGet = promisify(httpntlm.get);

// curl https://erpfr.ivalisgroup.com/DynamicsNAV/WS/IVALIS_FR/Codeunit/WSJOONCA -v --ntlm --negotiate -u absys.cyborg:tdrX226D
// curl https://erpfr.ivalisgroup.com/DynamicsNAV/WS/IVALIS_FR/Codeunit/WSJOONCA -v --ntlm --negotiate -u nav.joonca:YxL62t2h
const IVALIS_ERP_DOMAIN = true || IS_PROD ? 'https://erpfr.ivalisgroup.com' : 'https://erpfrtest.ivalisgroup.com';
const IVALIS_ERP_USERNAME = 'absys.cyborg';
const IVALIS_ERP_PASSWORD = 'tdrX226D';
// const IVALIS_ERP_USERNAME = 'nav.joonca';
// const IVALIS_ERP_PASSWORD = 'YxL62t2h';

export const getWSDL = async (service: IvalisErpService): Promise<string> => {
  const filepath = resolve(`${__dirname}/wsdl/${service}.xml`);
  try {
    await readFile(filepath);
  } catch (err) {
    const path = getServicePath(service);
    const url = `${IVALIS_ERP_DOMAIN}/${path}`;
    const results = await httpntlmGet({url, username: IVALIS_ERP_USERNAME, password: IVALIS_ERP_PASSWORD});
    const body = results.body; //.replace(new RegExp('http://erp:7047', 'g'), IVALIS_ERP_DOMAIN);
    await writeFile(filepath, body);
  }
  return filepath;
};

type IvalisErpService = 'WSJOONCA' | 'WSJOONCAJOBS' | 'WSJOONCAVLE';

const getServicePath = (service: IvalisErpService): string => {
  switch (service) {
    case 'WSJOONCA':
      return 'DynamicsNAV/WS/IVALIS_FR/Codeunit/WSJOONCA';
    case 'WSJOONCAJOBS':
      return 'DynamicsNAV/WS/IVALIS_FR/Page/WSJOONCAJOBS';
    case 'WSJOONCAVLE':
      return 'DynamicsNAV/WS/IVALIS_FR/Page/WSJOONCAVLE';
    default:
      throw new Error(`Invalid service "${service}"`);
  }
};

export type NTLMSecurityAuth = {username: string; password: string};

export const createIvalisErpClient = async (
  service: IvalisErpService,
  auth?: NTLMSecurityAuth
): Promise<soap.Client> => {
  const wsdl = await getWSDL(service);
  const path = getServicePath(service);
  const endpoint = `${IVALIS_ERP_DOMAIN}/${path}`;
  const client = await createClientAsync(wsdl, {
    endpoint,
    wsdl_headers: {connection: 'keep-alive'},
    wsdl_options: {
      // ignoredNamespaces: true,
      // overrideRootElement: {
      // namespace: 'xmlns:tns'
      // xmlnsAttributes: [
      //   {
      //     name: 'xmlns:ns2',
      //     value: 'http://tempuri.org/'
      //   },
      //   {
      //     name: 'xmlns:ns3',
      //     value: 'http://sillypets.com/xsd'
      //   }
      // ]
      // }
    }
  });
  // d(client.describe());
  client.setSecurity(
    new NTLMSecurity({
      username: auth?.username ?? IVALIS_ERP_USERNAME,
      password: auth?.password ?? IVALIS_ERP_PASSWORD
    })
  );
  return client;
};
