/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-ignore
import workerInvite from './worker/workerInvite.mjml';
import {defaults, eta} from 'src/config/eta';
import {TemplateFunction} from 'eta/dist/types/compile';

// const templates = {workerInvite};
// type TemplateKey = keyof typeof templates;
// type TemplateFunctions = Record<TemplateKey, TemplateFunction>;
// const compiled = Object.entries(templates).reduce<TemplateFunctions>((soFar, [key, value]) => {
//   soFar[key as TemplateKey] = eta.compile(value);
//   return soFar;
// }, {} as TemplateFunctions);

type RequiredEmailValues = {email: string; subject: string};

export const workerInviteCompiled = eta.compile(workerInvite);
export const workerInviteDefaults = {
  organizationName: 'IVALIS',
  subject: `🎉 IVALIS vous invite à rejoindre Joonca!`
};
export type WorkerInviteTemplatePayload = RequiredEmailValues & {organizationName: string};
export const workerInviteTemplate = (data: WorkerInviteTemplatePayload) => {
  return workerInviteCompiled({...defaults, ...data}, eta.config);
};
