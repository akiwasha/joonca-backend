// @docs https://github.com/sindresorhus/got

// import createError from 'http-errors';
import log, {chalkString, chalkNumber, chalkStringArray, chalkJson} from '@joonca/utils-logger';
import {get, map} from 'lodash';
import got, {HTTPError} from 'got';
import assert from 'assert';

import {IS_TEST, MJ_SMS_TOKEN, MJ_API_KEY_PUBLIC, MJ_API_KEY_PRIVATE, IS_DEV} from 'src/config/env';

type SmsRequest = {
  from: string;
  to: string;
  text: string;
};

// @docs https://dev.mailjet.com/guides-sms/#send-transactional-sms
export const sendSms = async ({from = 'Joonca', to, text}: SmsRequest) => {
  assert(!IS_TEST);
  log.info(`Sending a new SMS to=${chalkString(to)}" from=${chalkString(from)}`);
  const reqBody = {From: from, To: to, Text: text};
  try {
    const {body: resBody} = await got.post('https://api.mailjet.com/v4/sms-send', {
      json: true,
      headers: {Authorization: `Bearer ${MJ_SMS_TOKEN}`},
      body: reqBody
    });
    const mailjetStatusCode = resBody?.Status?.Code;
    const isOk = mailjetStatusCode === 1;
    if (!isOk) {
      log.warn(`Unexpected response after sending SMS: ${chalkJson(resBody)}`);
      throw new Error(`Invalid mailjet status code=${mailjetStatusCode}`);
    }
    return resBody.Status;
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode, statusMessage} = err;
      log.error(
        `Failed to send SMS, HTTPError statusCode=${chalkNumber(statusCode)}, statusMessage=${chalkString(
          statusMessage
        )}`
      );
      throw err;
    }
    log.error(`Failed to send SMS with unknown error`, err);
    throw err;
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
  assert(!IS_TEST);
  log.info(`Sending a new email to=${chalkStringArray(map(to, 'email'))} from=${chalkString(get(from, 'email'))}`);
  const From = {Email: from.email, Name: from.name};
  let To = to.map(({name, email}) => ({Name: name, Email: email}));
  const Cc = cc.map(({name, email}) => ({Name: name, Email: email}));
  const Bcc = bcc.map(({name, email}) => ({Name: name, Email: email}));
  if (IS_DEV) {
    To = [{Name: To[0].Name, Email: 'developers@joonca.com'}];
  } else {
    Bcc.push({Name: 'Joonca Developers', Email: 'developers@joonca.com'});
  }
  const reqBody = {Messages: [{From, To, Cc, Bcc, Subject: subject, TextPart: text, HtmlPart: html}]};
  try {
    const {body: resBody} = await got.post('https://api.mailjet.com/v3.1/send', {
      json: true,
      body: reqBody,
      auth: `${MJ_API_KEY_PUBLIC}:${MJ_API_KEY_PRIVATE}`
    });
    const {Messages: messages} = resBody;
    const isOk = Array.isArray(messages) && messages.length > 0 && messages[0].Status === 'success';
    log.info(
      `Sent an email to=${chalkStringArray(map(to, 'email'))} from=${chalkString(
        get(from, 'email')
      )} with result=${isOk}`
    );
    return {ok: isOk ? 1 : 0};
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
