import assert from 'assert';

export const NODE_ENV: string = process.env.NODE_ENV || 'development';
export const IS_TEST: boolean = NODE_ENV === 'test';
export const IS_PROD: boolean = NODE_ENV === 'production';
export const IS_DEV: boolean = NODE_ENV === 'development';
export const DEV_EMAIL: string = process.env.DEV_EMAIL || 'pierre-laurent@joonca.com';

// Sms via Mailjet (https://mailjet.com)
export const MJ_SMS_TOKEN: string = process.env.MJ_SMS_TOKEN || '';
IS_PROD && assert(MJ_SMS_TOKEN, 'Missing required `MJ_SMS_TOKEN` env var');
// Emails via Mailjet (https://mailjet.com)
export const MJ_API_KEY_PUBLIC: string = process.env.MJ_API_KEY_PUBLIC || '';
IS_PROD && assert(MJ_API_KEY_PUBLIC, 'Missing required `MJ_API_KEY_PUBLIC` env var');
export const MJ_API_KEY_PRIVATE: string = process.env.MJ_API_KEY_PRIVATE || '';
IS_PROD && assert(MJ_API_KEY_PRIVATE, 'Missing required `MJ_API_KEY_PRIVATE` env var');
// Push notifications via Onesignal (https://onesignal.com)
export const ONESIGNAL_API_KEY: string = process.env.ONESIGNAL_API_KEY || '';
IS_PROD && assert(ONESIGNAL_API_KEY, 'Missing required `ONESIGNAL_API_KEY` env var');
export const ONESIGNAL_APP_ID: string = process.env.ONESIGNAL_APP_ID || '';
IS_PROD && assert(ONESIGNAL_APP_ID, 'Missing required `ONESIGNAL_APP_ID` env var');
// Chat notifications via Slack
export const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || '';
IS_PROD && assert(SLACK_WEBHOOK_URL, 'Missing required `SLACK_WEBHOOK_URL` env var');
