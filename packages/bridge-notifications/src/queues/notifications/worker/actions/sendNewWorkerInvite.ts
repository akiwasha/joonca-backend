import {eta, etaDefaults, mjml, sendEmail, sendNotification, stripEmojis, templates} from '@joonca/utils-comms';
import log, {chalkString, chalkStringArray} from '@joonca/utils-logger';
import assert from 'assert';
import {Job} from 'bull';
import dayjs from 'dayjs';
import {application} from 'express';
import {getOrganization, getUserDevices} from 'src/api/joonca';

export const sendNewWorkerInvite = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {invite, clientId, organizationId} = data;

  assert(clientId, 'Missing `clientId` in job data');
  assert(organizationId, 'Missing `organizationId` in job data');
  const organization = await getOrganization(organizationId, {
    population: {}
  });

  const {email} = invite;
  const {name: organizationName} = organization;
  const subject = `🎉 ${organizationName} vous invite à rejoindre Joonca!`;

  const templateOutput = templates.workerInviteTemplate({email, subject: stripEmojis(subject), organizationName});
  const html = await mjml(templateOutput).html;

  log.info(`Sending an sendNewWorkerInvite notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [invite],
    subject,
    text: subject,
    html
  });
  // console.dir({emailRes});

  return {ok: 1};
};
