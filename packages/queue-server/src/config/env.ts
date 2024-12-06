export * from '@joonca/utils-server/src/config/env';

import {name, version, icon} from '../../package.json';

export const PACKAGE_NAME: string = name || process.env.npm_package_name || '';
export const PACKAGE_VERSION: string = version || process.env.npm_package_version || '';
export const PACKAGE_ICON: string = icon || process.env.npm_package_icon || '';

export const SHOULD_START: boolean = process.argv.includes('start') && !process.argv.includes('--dev');
export const IVALIS_BRIDGE_DISABLED = !!process.env.IVALIS_BRIDGE_DISABLED;
export const IVALIS_BRIDGE_CRON = process.env.IVALIS_BRIDGE_CRON || '*/5 * * * *';
export const WARDEN_SERVICE_CRON = process.env.WARDEN_SERVICE_CRON || '*/5 * * * *';
export const WARDEN_SERVICE_ACCOUNTINGJOB_CRON = process.env.WARDEN_SERVICE_ACCOUNTINGJOB_CRON || '0 7 * * 1'; // every monday at 7 AM
export const WARDEN_SERVICE_CARREFOURJOB_CRON = process.env.WARDEN_SERVICE_CARREFOURJOB_CRON || '0 7 * * *'; // every day at 7 AM
export const WARDEN_SERVICE_REMINDERJOB_CRON = process.env.WARDEN_SERVICE_REMINDERJOB_CRON || '0 8 * * *'; // every day at 8 AM
