import assert from 'assert';
import {Job, DoneCallback} from 'bull';
import log from '@joonca/utils-logger';
import {loadEmailTemplate, sendEmail} from '@joonca/utils-comms';

// @ts-ignore
// import applicationTemplate from 'src/templates/application.mjml';
// // const applicaitonTempalte = fs.readFileSync()
// const applicationTemplateHtml = mjml(applicationTemplate).html;
// d({applicationTemplate, applicationTemplateHtml});

export const notifyApplicationCreate = async (job: Job) => {
  const {id, name, data, queue} = job;
  // d('notifyApplicationCreate', {id, name, data});
  const {applicationSid} = data;
  assert(applicationSid, 'Missing `applicationSid` in job data');
  // @TODO via HTTP API calls?
  const {mongo} = queue.locals;
  const Application = mongo.model('Application');
  const application = await Application.findOne(
    {_sid: applicationSid},
    {population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}}
  );

  const text = `Une nouvelle candidature a été postée sur votre mission se déroulant à Paris, 75015 à partir du 12/03/2019!`;
  const html = await loadEmailTemplate('application');
  const body = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: 'Olivier Louvignes', email: 'olivier@mgcrea.io'}],
    subject: '🎉 Nouvelle candidature!',
    text,
    html
  });

  return body;
};

export const notifyApplicationUpdate = async (job: Job) => {
  const {id, name, data} = job;
  d('notifyApplicationUpdate', {id, name, data});
  return {ok: 1, n: 1};
};

export default async (job: Job, done: DoneCallback) => {
  const {id, name, data} = job;
  log.info(`Processing job with id="${id}" and name="${name}"...`);
  try {
    switch (name) {
      case 'notifyApplicationCreate': {
        const res = await notifyApplicationCreate(job);
        done(null, res);
        break;
      }
      case 'notifyApplicationUpdate': {
        const res = await notifyApplicationUpdate(job);
        done(null, res);
        break;
      }
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    done(err);
    return;
  }
};
