import mjml from 'mjml';
import {sendSms, sendEmail} from './providers/mailjet';
import {sendNotification} from './providers/onesignal';
import {captureMessage} from './providers/sentry';
import {
  sendMessage as sendSlackMessage,
  notifyAboutCreatedUser as notifySlackAboutCreatedUser,
  notifyAboutCreatedWorker as notifySlackAboutCreatedWorker
} from './providers/slack';

// import {promisify} from 'util';
// import {memoize} from 'lodash';
// import fs from 'fs';
// const readFile = promisify(fs.readFile);
// const lazyReadTemplateFile = memoize(async (templateName: string) => {
//   const fileContents = await readFile(`${__dirname}/templates/${templateName}.mjml`);
//   return fileContents.toString('utf8');
// });

// const loadEmailTemplate = async (name: string) => {
//   // const template = await lazyReadTemplateFile(templateName);
//   const template = templates[name];
//   if (!template) {
//     throw new Error(`Missing template with name="${name}"`);
//   }
//   const {html, err} = mjml(template);
//   if (err) {
//     throw new Error(err);
//   }
//   return html;
// };

export {
  sendSms,
  sendEmail,
  sendNotification,
  captureMessage,
  sendSlackMessage,
  notifySlackAboutCreatedUser,
  notifySlackAboutCreatedWorker,
  mjml
};
