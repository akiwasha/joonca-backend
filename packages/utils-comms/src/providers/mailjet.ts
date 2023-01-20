// @docs https://github.com/sindresorhus/got

// import createError from 'http-errors';
import log, {chalkJson, chalkNumber, chalkString, chalkStringArray} from '@joonca/utils-logger';
import assert from 'assert';
import got, {HTTPError} from 'got';
import {get, map} from 'lodash';
import {DEV_EMAIL, IS_PROD, IS_TEST, MJ_API_KEY_PRIVATE, MJ_API_KEY_PUBLIC, MJ_SMS_TOKEN} from 'src/config/env';

type SmsRequest = {
  from: string;
  to: string;
  text: string;
};

type SmsResponse = {
  Status: {
    Code: number;
  };
};

// @docs https://dev.mailjet.com/guides-sms/#send-transactional-sms
export const sendSms = async ({from = 'Joonca', to, text}: SmsRequest) => {
  assert(!IS_TEST);
  log.info(`Sending a new SMS to=${chalkString(to)}" from=${chalkString(from)}`);
  const reqBody = {From: from, To: to, Text: text};
  try {
    const {body: resBody} = await got.post<SmsResponse>('https://api.mailjet.com/v4/sms-send', {
      responseType: 'json',
      headers: {Authorization: `Bearer ${MJ_SMS_TOKEN}`},
      json: reqBody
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
      const {statusCode, statusMessage} = err.response;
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
  to?: Array<EmailRecipient>;
  cc?: Array<EmailRecipient>;
  bcc?: Array<EmailRecipient>;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};
type EmailResponse = {
  Messages: Array<{Status: string}>;
};
// @docs https://dev.mailjet.com/guides/index.html#send-api-v3-1
export const sendEmail = async ({
  from,
  to = [],
  cc = [],
  bcc = [],
  subject,
  text,
  html,
  replyTo
}: EmailRequest): Promise<{ok: 1 | 0}> => {
  assert(!IS_TEST);
  assert(
    to.every(({email}) => !!email),
    'Missing email'
  );
  log.info(`Sending a new email to=${chalkStringArray(map(to, 'email'))} from=${chalkString(get(from, 'email'))}`);
  const From = {Email: from.email, Name: from.name};
  let To = to.map(({name, email}) => ({Name: name, Email: email}));
  const Cc = cc.map(({name, email}) => ({Name: name, Email: email}));
  const Bcc = bcc.map(({name, email}) => ({Name: name, Email: email}));
  let actualSubject = subject;
  if (!IS_PROD || to.length < 1) {
    To = [{Name: 'Joonca Developers', Email: DEV_EMAIL}];
    if (to.length > 0) {
      actualSubject = `${subject} | (for ${to[0].name} <${to[0].email}>)`;
    }
  } else {
    Bcc.push({Name: 'Joonca Developers', Email: DEV_EMAIL});
  }
  const reqBody = {
    Messages: [
      {
        From,
        To,
        Cc,
        Bcc,
        Subject: actualSubject,
        TextPart: text,
        HtmlPart: html,
        Headers: replyTo ? {'Reply-To': replyTo} : {}
      }
    ]
  };
  try {
    const {body: resBody} = await got.post<EmailResponse>('https://api.mailjet.com/v3.1/send', {
      responseType: 'json',
      json: reqBody,
      username: MJ_API_KEY_PUBLIC,
      password: MJ_API_KEY_PRIVATE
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
      const {code, message} = err;
      log.warn(
        `Failed to send email, HTTPError statusCode=${chalkNumber(code)}, statusMessage=${chalkString(message)}`
      );
      throw err;
    }
    log.warn(`Failed to send email with unknown error`, err);
    throw err;
  }
};
