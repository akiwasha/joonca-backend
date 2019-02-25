// @docs https://github.com/sindresorhus/got

// import createError from 'http-errors';
import log, {chalkString, chalkNumber, chalkStringArray} from '@joonca/utils-logger';
import {get, map} from 'lodash';
import got, {HTTPError} from 'got';

import {IS_TEST, MJ_SMS_TOKEN, MJ_API_KEY_PUBLIC, MJ_API_KEY_PRIVATE} from 'src/config/env';

type SmsRequest = {
  from: string;
  to: string;
  text: string;
};

// @docs https://dev.mailjet.com/guides-sms/#send-transactional-sms
export const sendSms = async ({from = 'Joonca', to, text}: SmsRequest) => {
  log.info(`Sending a new SMS to=${chalkString(to)}" from=${chalkString(from)}`);
  // @TODO mock?
  if (IS_TEST) {
    return {ok: 1};
  }
  const reqBody = {From: from, To: to, Text: text};
  try {
    const {body: resBody} = await got.post('https://api.mailjet.com/v4/sms-send', {
      json: true,
      headers: {Authorization: `Bearer ${MJ_SMS_TOKEN}`},
      body: reqBody
    });
    d('sendSms', Object.keys({resBody}));
    return {ok: 1};
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode, statusMessage} = err;
      log.warn(
        `Failed to send SMS, HTTPError statusCode=${chalkNumber(statusCode)}, statusMessage=${chalkString(
          statusMessage
        )}`
      );
      return {ok: 0, err: {code: err.statusCode, message: err.statusMessage}};
    }
    log.warn(`Failed to send SMS with unknown error`, err);
    return {ok: 0};
  }
};

type EmailRecipient = {
  email: string;
  name: string;
};

type EmailRequest = {
  from: EmailRecipient;
  to: Array<EmailRecipient>;
  cc?: Array<EmailRecipient>;
  bcc?: Array<EmailRecipient>;
  subject: string;
  text: string;
  html?: string;
};

// @docs https://dev.mailjet.com/guides/index.html#send-api-v3-1
export const sendEmail = async ({from, to, cc = [], bcc = [], subject, text, html}: EmailRequest) => {
  log.info(`Sending a new email to=${chalkStringArray(map(to, 'email'))} from=${chalkString(get(from, 'email'))}`);
  const From = {Email: from.email, Name: from.name};
  const To = to.map(({name, email}) => ({Name: name, Email: email}));
  const Cc = cc.map(({name, email}) => ({Name: name, Email: email}));
  const Bcc = bcc.map(({name, email}) => ({Name: name, Email: email}));
  // @TODO mock?
  if (IS_TEST) {
    return {ok: 1};
  }
  const reqBody = {Messages: [{From, To, Cc, Bcc, Subject: subject, TextPart: text, HtmlPart: html}]};
  try {
    const {body: resBody} = await got.post('https://api.mailjet.com/v3.1/send', {
      json: true,
      body: reqBody,
      auth: `${MJ_API_KEY_PUBLIC}:${MJ_API_KEY_PRIVATE}`
    });
    d('sendEmail', Object.keys({resBody}));
    return {ok: 1};
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode, statusMessage} = err;
      log.warn(
        `Failed to send email, HTTPError statusCode=${chalkNumber(statusCode)}, statusMessage=${chalkString(
          statusMessage
        )}`
      );
      return {ok: 0, err: {code: err.statusCode, message: err.statusMessage}};
    }
    log.warn(`Failed to send email with unknown error`, err);
    return {ok: 0};
  }
};

/*


/*
{
  "Messages": [
    {
    "Status": "success",
    "To": [
        {
        "Email": "passenger1@mailjet.com",
        "MessageUUID": "123",
        "MessageID": 456,
        "MessageHref": "https://api.mailjet.com/v3/message/456"
        },
        {
        "Email": "passenger2@mailjet.com",
        "MessageUUID": "124",
        "MessageID": 457,
        "MessageHref": "https://api.mailjet.com/v3/message/457"
        }
      ],
    "Cc": [
        {
        "Email": "copilot@mailjet.com",
        "MessageUUID": "125",
        "MessageID": 458,
        "MessageHref": "https://api.mailjet.com/v3/message/458"
        }
      ],
    "Bcc": [
        {
        "Email": "air-traffic-control@mailjet.com",
        "MessageUUID": "126",
        "MessageID": 459,
        "MessageHref": "https://api.mailjet.com/v3/message/459"
        }
      ]
    }
  ]
}
*/
