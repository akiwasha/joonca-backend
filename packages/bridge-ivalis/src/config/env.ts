import {resolve} from 'path';
import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';
export const FIXTURES_PATH: string = resolve(`${__dirname}../../../test/fixtures`);
// Databases
export const REDIS_URI = process.env.REDIS_URI || 'redis://redis:6379';
export const REDIS_PASSWORD = process.env.REDIS_PASSWORD || '';
// Others
export const USER_AGENT: string = `${name}@${version}`;
export const IVALIS_ORGANIZATION_ID: string = '5c4ac9bc0405f793cf059a65';
export const IVALIS_POSITION_ID: string = '5c4212a9ddbc28dd66289f3b';
export const IVALIS_CONTACT_NUMBER: string = '+33181881280';
export const IVALIS_CONTACT_EMAIL: string = 'catherine.mocquery@ivalisgroup.com';

export const IVALIS_ENV: 'sandbox' | 'production' = 'production';
// Sandbox
// export const IVALIS_API_ENDPOINT: string = 'https://esb.test.ivalisgroup.com/services/hrprovider/v0.4';
// export const IVALIS_API_KEY: string = '501a8bcc-a5cc-4fae-a0fe-8571901e6535';
// Production
export const IVALIS_API_ENDPOINT: string = 'https://esb.ivalisgroup.com/services/hrprovider/v1.0';
export const IVALIS_API_KEY: string = 'e4797dda-6f32-42c0-ba53-3e2f4774b5ee';

export const MINIMUM_SALARY: number = 10.03; // 2019 @see https://www.service-public.fr/particuliers/vosdroits/F2300

export const JOONCA_API_ENDPOINT: string = process.env.JOONCA_API_ENDPOINT || 'http://joonca-release-api.joonca';
export const JOONCA_IVALIS_API_KEY: string = process.env.JOONCA_IVALIS_API_KEY || '';
