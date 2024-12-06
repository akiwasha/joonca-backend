import type {Mission, User} from '@joonca/typings';
import {mjml, sendEmail, sendNotification, sendSms} from '@joonca/utils-comms';
import log, {chalkString, chalkStringArray} from '@joonca/utils-logger';
import assert from 'assert';
import {Job} from 'bull';
import dayjs from 'dayjs';
import {
  getApplication,
  getEnrollment,
  getMission,
  getTimesheet,
  getUser,
  getUserDevices,
  getOrganization
} from 'src/api/joonca';
import {APP_URL_PREFIX, JOONCA_AUTH_ENDPOINT} from 'src/config/env';
import templates from 'src/templates';

export * from './actions';

// Debug

export const debugSendSms = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {from, to, text = 'test'} = data;
  assert(from, 'Missing `from` in job data');
  assert(to, 'Missing `to` in job data');
  log.info(`Sending a new debug SMS from=${chalkString(from)} to=${chalkString(to)} with text=${chalkString(text)}`);
  const res = await sendSms({from, to, text});
  log.debug(`sendSms returned=${chalkString(JSON.stringify(res))}`);
  return res;
};

export const debugSendEmail = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {from, to, subject = 'test', text = 'test', html} = data;
  assert(from, 'Missing `from` in job data');
  assert(to, 'Missing `to` in job data');
  log.info(
    `Sending a new debug Email from=${chalkString(from)} to=${chalkString(to)} with subject=${chalkString(subject)}`
  );
  const res = await sendEmail({from, to, subject, text, html});
  log.debug(`sendEmail returned=${chalkString(JSON.stringify(res))}`);
  return res;
};

export const debugSendNotificationToUser = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {userSid, subject = 'test', text = 'test', route} = data;
  assert(userSid, 'Missing `userSid` in job data');
  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (!devices.length) {
    log.warn(`User with sid=${chalkString(userSid)} has no devices`);
    return;
  }
  const to = devices.map((device) => device.notifications.userId);
  // const route = `/applications/${applicationSid}`;
  log.info(
    `Sending a new debug Notification to user with sid=${chalkString(userSid)} with subject=${chalkString(subject)}`
  );
  const res = await sendNotification({
    to,
    headings: {en: subject},
    contents: {en: text},
    collapse_id: route,
    data: {route},
    app_url: `${APP_URL_PREFIX}${route}`
  });
  log.debug(`sendNotification returned=${chalkString(JSON.stringify(res))}`);
  return res;
};

// Prod

export const notifyUserAboutVerificationCode = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyUserAboutVerificationCode', {id, name, data});
  const {phoneNumber, verificationCode} = data;
  assert(phoneNumber, 'Missing `phoneNumber` in job data');
  assert(verificationCode, 'Missing `verificationCode` in job data');
  log.info(`Sending a new verificationCode via SMS to phoneNumber=${chalkString(phoneNumber)}`);
  const res = await sendSms({from: 'Joonca', to: phoneNumber, text: `Votre code est ${verificationCode}`});
  return res;
};

export const notifyClientAboutVerificationCode = async (job: Job): Promise<unknown> => {
  const {id, name: jobName, data} = job;
  const {userSid, verificationCode} = data;
  assert(userSid, 'Missing `userSid` in job data');
  const user = await getUser(userSid, {
    projection: {_sid: 1, firstName: 1, lastName: 1, email: 1, verificationCode: 1}
  });
  const {verificationCode: latestVerificationCode} = user;
  if (latestVerificationCode !== verificationCode) {
    log.warn(
      `User with _sid="${userSid}" verification code has changed ("${latestVerificationCode}" vs. "${verificationCode}" expected), skipping email`
    );
    return {ok: 0};
  }

  const text = `Votre code de vérification Joonca est: ${verificationCode}`;
  const {firstName, lastName, email} = user;
  const templateOutput = templates.client.verificationCode(user);
  const html = await mjml(templateOutput).html;
  log.info(`Sending a verificationCode notification to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject: 'Votre code de vérification Joonca',
    text,
    html
  });

  return res;
};

export const notifyClientAboutNewApplication = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {applicationSid} = data;
  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  if (!application) {
    log.warn(`Application=${chalkString(applicationSid)} not found`);
    return {ok: 0};
  }

  const {mission, organization} = application;
  const {_sid: missionSid, startsAt, isRemote, place, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;
  // const {firstName, lastName} = user; applicant
  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {name: organizationName, contactEmail: email} = organization;
  if (!email) {
    log.warn(`Missing organisation=${chalkString(organizationName)} email!`);
    return;
  }

  const text = `Une nouvelle candidature a été postée sur votre mission se déroulant${location} à partir du ${startDate}!`;

  const templateOutput = templates.client.newApplication({
    missionSid,
    location,
    organizationName,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending a newApplication notification to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: organizationName, email}],
    subject: '🎉 Nouvelle candidature!',
    text,
    html
  });

  return res;
};

export const notifyClientAboutCancelledApplication = async (job: Job) => {
  const {id, name, data} = job;
  // d('notifyClientAboutCancelledApplication', {id, name, data});
  const {applicationSid} = data;
  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });
  // @TODO
  return {ok: 1};
};
export const notifyClientAboutConfirmedApplication = async (job: Job) => {
  const {id, name, data} = job;
  // d('notifyClientAboutConfirmedpplication', {id, name, data});
  const {applicationSid} = data;
  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });
  // @TODO
  return {ok: 1};
};
export const notifyClientAboutEndedMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing `missionSid` in job data');
  const mission = await getMission(missionSid, {
    population: {organization: 1, position: 1}
  });

  const {status} = mission;
  if (status !== 'ended') {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not ended anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }
  // @TODO
  return {ok: 1};
};

export const notifyClientAboutTerminatedMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing `missionSid` in job data');
  const mission = await getMission(missionSid, {
    population: {organization: 1, position: 1}
  });

  const {status} = mission;
  if (status !== 'terminated') {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not terminated anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }

  const {organization} = mission;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {name: organizationName, contactEmail: email} = organization;
  if (!email) {
    log.warn(`Missing organisation=${chalkString(organizationName)} email!`);
    return;
  }

  const text = `Votre mission prévue${location} à partir du ${startDate} a été cloturée`;

  const templateOutput = templates.client.terminatedMission({location, organizationName, startDate});
  const html = await mjml(templateOutput).html;
  log.info(`Sending a terminatedMission notification to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: organizationName, email}],
    subject: 'Mission cloturée',
    text,
    html
  });

  return res;
};

export const notifyClientAboutCancelledMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing `missionSid` in job data');
  const mission = await getMission(missionSid, {
    population: {organization: 1, position: 1}
  });

  const {status} = mission;
  if (!['cancelled', 'aborted'].includes(status)) {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not cancelled/aborted anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }

  const {organization} = mission;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {name: organizationName, contactEmail: email} = organization;
  if (!email) {
    log.warn(`Missing organisation=${chalkString(organizationName)} email!`);
    return;
  }

  const text = `Votre mission prévue${location} à partir du ${startDate} a été annulée`;

  const templateOutput = templates.client.terminatedMission({location, organizationName, startDate});
  const html = await mjml(templateOutput).html;
  log.info(`Sending a terminatedMission notification to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: organizationName, email}],
    subject: 'Mission annulée',
    text,
    html
  });

  return res;
};

export const notifyClientAboutPublishedMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;
  assert(missionSid, 'Missing `missionSid` in job data');
  const mission = await getMission(missionSid, {
    population: {organization: 1, position: 1}
  });

  const {status} = mission;
  if (!['published'].includes(status)) {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not published anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }

  const {organization} = mission;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {name: organizationName, contactEmail: email} = organization;
  if (!email) {
    log.warn(`Missing organisation=${chalkString(organizationName)} email!`);
    return;
  }

  const subject = '🎉 Mission publiée!';
  const text = `Votre mission prévue${location} à partir du ${startDate} a été publiée!`;

  const templateOutput = templates.client.publishedMission({
    missionSid,
    location,
    organizationName,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending a publishedMission notification to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: organizationName, email}],
    subject,
    text,
    html
  });

  return res;
};

// Workers

export const notifyWorkerAboutAcceptedApplication = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutAcceptedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (!['accepted', 'scheduled'].includes(clientStatus)) {
    log.warn(
      `Client status for application=${chalkString(
        applicationSid
      )} is not accepted/scheduled anymore, clientStatus=${chalkString(clientStatus)} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '🎉 Candidature acceptée!';
  const text = `Votre candidature pour la mission se déroulant${location} à partir du ${startDate} a été acceptée!`;
  const template = clientStatus === 'accepted' ? 'acceptedApplication' : 'scheduledApplication';
  const templateOutput = templates.worker[template]({
    applicationSid,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an acceptedApplication notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (!devices.length) {
    log.warn(`User with sid=${chalkString(userSid)} has no devices`);
    return {ok: 1};
  }
  const to = devices.map((device) => device.notifications.userId);
  const route = `applications/${applicationSid}`;
  log.info(`Sending an acceptedApplication notification to userIds=${chalkStringArray(to)}`);
  const notifRes = await sendNotification({
    to,
    headings: {en: subject},
    contents: {en: text},
    collapse_id: route, // eslint-disable-line @typescript-eslint/camelcase
    data: {route},
    app_url: `${APP_URL_PREFIX}${route}`
  });

  return {ok: 1};
};

export const notifyWorkerAboutQueuedApplication = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutAcceptedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (!['queued'].includes(clientStatus)) {
    log.warn(
      `Client status for application=${chalkString(applicationSid)} is not queued anymore, clientStatus=${chalkString(
        clientStatus
      )} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = `🎉 Candidature validée sur liste d'attente!`;
  const text = `Votre candidature pour la mission se déroulant${location} à partir du ${startDate} a été validée sur liste d'attente!`;
  const template = 'queuedApplication';
  const templateOutput = templates.worker[template]({
    applicationSid,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an ${template} notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (!devices.length) {
    log.warn(`User with sid=${chalkString(userSid)} has no devices`);
    return {ok: 1};
  }
  const to = devices.map((device) => device.notifications.userId);
  const route = `applications/${applicationSid}`;
  log.info(`Sending an acceptedApplication notification to userIds=${chalkStringArray(to)}`);
  const notifRes = await sendNotification({
    to,
    headings: {en: subject},
    contents: {en: text},
    collapse_id: route,
    data: {route},
    app_url: `${APP_URL_PREFIX}${route}`
  });

  return {ok: 1};
};

export const notifyWorkerAboutRejectedApplication = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (clientStatus !== 'rejected') {
    log.warn(
      `Client status for application=${chalkString(applicationSid)} is not rejected anymore, clientStatus=${chalkString(
        clientStatus
      )} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '😭 Candidature non retenue.';
  const text = `Ta candidature pour la mission se déroulant${location} à partir du ${startDate} n'a pas été retenue...`;

  const templateOutput = templates.worker.rejectedApplication({firstName, lastName, location, startDate});
  const html = await mjml(templateOutput).html;
  log.info(`Sending an rejectedApplication notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    const route = `applications/${applicationSid}`;
    log.info(`Sending an rejectedApplication notification to userIds=${chalkStringArray(to)}`);
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route, // eslint-disable-line @typescript-eslint/camelcase
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutRevertedApplication = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (clientStatus !== 'pending') {
    log.warn(
      `Client status for application=${chalkString(applicationSid)} is not pending anymore, clientStatus=${chalkString(
        clientStatus
      )} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '😭 Candidature déprogrammée.';
  const text = `Sans réponse de ta part dans les temps, ta candidature pour la mission se déroulant${location} à partir du ${startDate} a été déprogrammée.`;

  const templateOutput = templates.worker.revertedApplication({firstName, lastName, location, startDate});
  const html = await mjml(templateOutput).html;
  log.info(`Sending an revertedApplication notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    const route = `applications/${applicationSid}`;
    log.info(`Sending an revertedApplication notification to userIds=${chalkStringArray(to)}`);
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route, // eslint-disable-line @typescript-eslint/camelcase
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutTerminatedApplication = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (clientStatus !== 'terminated') {
    log.warn(
      `Client status for application=${chalkString(
        applicationSid
      )} is not terminated anymore, clientStatus=${chalkString(clientStatus)} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '😭 Candidature annulée.';
  const text = `Ta candidature pour la mission se déroulant${location} à partir du ${startDate} a été annulée automatiquement...`;

  const templateOutput = templates.worker.terminatedApplication({firstName, lastName, location, startDate});
  const html = await mjml(templateOutput).html;
  log.info(`Sending an terminatedApplication notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    const route = `applications/${applicationSid}`;
    log.info(`Sending an terminatedApplication notification to userIds=${chalkStringArray(to)}`);
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutScheduledMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (clientStatus !== 'scheduled') {
    log.warn(
      `Client status for application=${chalkString(
        applicationSid
      )} is not scheduled anymore, clientStatus=${chalkString(clientStatus)} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '⏰ Mission programmée!';
  const text = `La mission se déroulant${location} à partir du ${startDate} est programmée!`;

  const templateOutput = templates.worker.scheduledMission({
    applicationSid,
    subject,
    text,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an scheduledMission notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    log.info(`Sending an scheduledMission notification to userIds=${chalkStringArray(to)}`);
    const route = `applications/${applicationSid}`;
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyEnrolledWorkerAboutCancelledMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {enrollmentSid} = data;

  assert(enrollmentSid, 'Missing `enrollmentSid` in job data');

  const enrollment = await getEnrollment(enrollmentSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {status} = enrollment;
  if (status !== 'cancelled') {
    log.warn(
      `Status for enrollment=${chalkString(enrollmentSid)} is not cancelled anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }
  const {mission, user} = enrollment;

  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '⏰ Mission annulée!';
  const text = `La mission se déroulant${location} à partir du ${startDate} a été annulée!`;

  const templateOutput = templates.worker.cancelledMission({
    enrollmentSid,
    subject,
    text,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an cancelledMission notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    log.info(`Sending an cancelledMission notification to userIds=${chalkStringArray(to)}`);
    const route = `enrollments/${enrollmentSid}`;
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutCancelledMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {clientStatus} = application;
  if (clientStatus !== 'cancelled') {
    log.warn(
      `Client status for application=${chalkString(
        applicationSid
      )} is not cancelled anymore, clientStatus=${chalkString(clientStatus)} instead`
    );
    return {ok: 0};
  }
  const {mission, user} = application;

  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '⏰ Mission annulée!';
  const text = `La mission se déroulant${location} à partir du ${startDate} a été annulée!`;

  const templateOutput = templates.worker.cancelledMission({
    applicationSid,
    subject,
    text,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an cancelledMission notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    log.info(`Sending an cancelledMission notification to userIds=${chalkStringArray(to)}`);
    const route = `applications/${applicationSid}`;
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutCancelledEnrollment = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {enrollmentSid} = data;

  assert(enrollmentSid, 'Missing `enrollmentSid` in job data');
  const enrollment = await getEnrollment(enrollmentSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {status} = enrollment;
  if (status !== 'cancelled') {
    log.warn(
      `Client status for enrollment=${chalkString(enrollmentSid)} is not cancelled anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }
  const {mission, user} = enrollment;

  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '⏰ Inscription annulée!';
  const text = `La mission se déroulant${location} à partir du ${startDate} a été annulée!`;

  const templateOutput = templates.worker.cancelledEnrollment({
    enrollmentSid,
    subject,
    text,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an cancelledEnrollment notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    log.info(`Sending an cancelledEnrollment notification to userIds=${chalkStringArray(to)}`);
    const route = `enrollments/${enrollmentSid}`;
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutRescheduledMission = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {applicationSid} = data;

  assert(applicationSid, 'Missing `applicationSid` in job data');
  const application = await getApplication(applicationSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  // @TODO use status
  const {clientStatus} = application;
  if (clientStatus !== 'scheduled') {
    log.warn(
      `Client status for application=${chalkString(
        applicationSid
      )} is not scheduled anymore, clientStatus=${chalkString(clientStatus)} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = application;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = '⏰ Mission reprogrammée!';
  const text = `La mission se déroulant${location} à partir du ${startDate} a été reprogrammée!`;

  const templateOutput = templates.worker.rescheduledMission({
    applicationSid,
    subject,
    text,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an rescheduledMission notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications.userId);
    log.info(`Sending an rescheduledMission notification to userIds=${chalkStringArray(to)}`);
    const route = `applications/${applicationSid}`;
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerAboutSubmittedTimesheet = async (job: Job) => {
  const {id, name: jobName, data} = job;
  // d('notifyWorkerAboutRejectedApplication', {id, jobName, data});
  const {timesheetSid} = data;

  assert(timesheetSid, 'Missing `timesheetSid` in job data');
  const timesheet = await getTimesheet(timesheetSid, {
    population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });

  const {status} = timesheet;
  if (status !== 'submitted') {
    log.warn(
      `Client status for timesheet=${chalkString(timesheetSid)} is not scheduled anymore, status=${chalkString(
        status
      )} instead`
    );
    return {ok: 0};
  }

  const {mission, user} = timesheet;
  const {startsAt, place, isRemote, locationApproximateDetails} = mission;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const {_sid: userSid, firstName, lastName, email} = user; // applicant

  const subject = "⏰ Relevé d'heures disponible!";
  const text = `Ton relevé d'heures concernant la mission se déroulant${location} à partir du ${startDate} a a été envoyé!`;

  const templateOutput = templates.worker.submittedTimesheet({
    timesheetSid,
    subject,
    text,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  log.info(`Sending an submittedTimesheet notification to email=${chalkString(email)}`);
  const emailRes = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (devices.length) {
    const to = devices.map((device) => device.notifications?.userId).filter(Boolean);
    if (!to.length) {
      return {ok: 1};
    }
    log.info(`Sending an submittedTimesheet notification to userIds=${chalkStringArray(to)}`);
    const route = `timesheets/${timesheetSid}`;
    const notifRes = await sendNotification({
      to,
      headings: {en: subject},
      contents: {en: text},
      collapse_id: route,
      data: {route},
      app_url: `${APP_URL_PREFIX}${route}`
    });
  }

  return {ok: 1};
};

export const notifyWorkerUserAboutEmailVerificationLink = async (job: Job) => {
  const {data} = job;
  const {userSid, email, token} = data;

  assert(userSid, 'Missing `userSid` in job data');
  assert(email, 'Missing `email` in job data');
  assert(token, 'Missing `token` in job data');

  const user = await getUser(userSid, {
    projection: {_sid: 1, firstName: 1, lastName: 1}
  });
  const {firstName, lastName} = user;
  const verificationLink = `${JOONCA_AUTH_ENDPOINT}/workers/verify-email?token=${token}`;
  const templateOutput = templates.worker.emailVerification({...user, verificationLink});
  const html = await mjml(templateOutput).html;
  const subject = '📧 Vérification de votre adresse email';
  const text = `Veuillez cliquer sur le lien suivant pour vérifier votre adresse email: ${verificationLink}`;
  log.info(`Sending an email verification link to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });
  return res;
};

export const notifyWorkerUserAboutAccountDeletionLink = async (job: Job) => {
  const {data} = job;
  const {userSid, email, token} = data;

  assert(userSid, 'Missing `userSid` in job data');
  assert(email, 'Missing `email` in job data');
  assert(token, 'Missing `token` in job data');

  const user = await getUser(userSid, {
    projection: {_sid: 1, firstName: 1, lastName: 1}
  });
  const {firstName, lastName} = user;
  const verificationLink = `${JOONCA_AUTH_ENDPOINT}/users/delete-account?token=${token}`;
  const templateOutput = templates.user.accountDeletion({...user, verificationLink});
  const html = await mjml(templateOutput).html;
  const subject = '📧 Suppression de votre compte Joonca';
  const text = `Veuillez cliquer sur le lien suivant pour confirmer la suppression de votre compte Joonca: ${verificationLink}`;
  log.info(`Sending an account deletion link to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });
  return res;
};

export const notifyClientUserAboutSubmittedInvoices = async (job: Job) => {
  const {data} = job;
  const {userSid, organizationSid, email, submittedInvoicesCount} = data;

  assert(userSid, 'Missing `userSid` in job data');
  assert(organizationSid, 'Missing `organizationSid` in job data');
  assert(email, 'Missing `email` in job data');

  const user = await getUser(userSid, {
    projection: {_sid: 1, firstName: 1, lastName: 1}
  });

  const organization = await getOrganization(organizationSid, {projection: {_sid: 1, name: 1}});
  const {firstName, lastName} = user;
  const templateOutput = templates.client.submittedInvoicesReminder({
    submittedInvoicesCount,
    organizationName: organization.name
  });

  const html = await mjml(templateOutput).html;
  const subject = '📝 Nouvelles factures à récupérer';
  const text = `Il y a ${submittedInvoicesCount} factures à récupérer / télécharger sur votre espace Joonca.`;
  log.info(`Sending a submitted invoices reminder to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });
  return res;
};

export const notifyWorkerAboutUnconfirmedApplication = async (job: Job) => {
  const {data} = job;
  const {applicationSid} = data;
  assert(applicationSid, 'Missing `applicationSid` in job data');

  const application = await getApplication(applicationSid, {
    population: {user: 1, mission: 1}
  });

  const {firstName, lastName, email, _sid: userSid} = application.user as Required<User>;
  const {startsAt, place, isRemote, locationApproximateDetails} = application.mission as Required<Mission>;
  const location = isRemote
    ? ''
    : locationApproximateDetails
    ? ` à ${locationApproximateDetails}`
    : ` à ${place?.locality} (${place?.postalCode})`;

  const startDate = dayjs(startsAt).format('DD/MM/YYYY');
  const templateOutput = templates.worker.unconfirmedApplication({
    applicationSid,
    firstName,
    lastName,
    location,
    startDate
  });
  const html = await mjml(templateOutput).html;
  const subject = '📝 Candidature en attente de confirmation';
  const text = `Ta candidature est en attente de confirmation. Confirme la pour valider ta participation à la mission!`;
  log.info(`Sending an unconfirmed application reminder to email=${chalkString(email)}`);
  const res = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: `${firstName} ${lastName}`, email}],
    subject,
    text,
    html
  });

  const devices = await getUserDevices(userSid, {
    filter: {'notifications.isEnabled': true},
    projection: {brand: 1, model: 1, 'notifications.userId': 1}
  });
  if (!devices.length) {
    log.warn(`User with sid=${chalkString(userSid)} has no devices`);
    return {ok: 1};
  }
  const to = devices.map((device) => device.notifications.userId);
  const route = `applications/${applicationSid}`;
  log.info(`Sending an unconfirmedApplication notification to userIds=${chalkStringArray(to)}`);
  const notifRes = await sendNotification({
    to,
    headings: {en: subject},
    contents: {en: text},
    collapse_id: route, // eslint-disable-line @typescript-eslint/camelcase
    data: {route},
    app_url: `${APP_URL_PREFIX}${route}`
  });
  return {ok: 1};
};
