import mjml from 'mjml';
import {promisify} from 'util';
import fs from 'fs';
import {sendSms, sendEmail} from './providers/mailjet';
import {memoize} from 'lodash';
import templates from './templates';

const readFile = promisify(fs.readFile);

const lazyReadTemplateFile = memoize(async (templateName: string) => {
  const fileContents = await readFile(`${__dirname}/templates/${templateName}.mjml`);
  return fileContents.toString('utf8');
});

const loadEmailTemplate = async (name: string) => {
  // const template = await lazyReadTemplateFile(templateName);
  const template = templates[name];
  if (!template) {
    throw new Error(`Missing template with name="${name}"`);
  }
  const {html, err} = mjml(template);
  if (err) {
    throw new Error(err);
  }
  return html;
};

export {sendSms, sendEmail, loadEmailTemplate, mjml};
