import assert from 'assert';
import {Job, DoneCallback} from 'bull';
import log from '@joonca/utils-logger';
import {sendEmail} from '@joonca/utils-comms';

export const notifyApplicationCreate = async (job: Job) => {
  const {id, name, data, queue} = job;
  d('notifyApplicationCreate', {id, name, data});
  const {applicationSid} = data;
  assert(applicationSid, 'Missing `applicationSid` in job data');
  // @TODO via HTTP API calls?
  const {mongo} = queue.locals;
  const Application = mongo.model('Application');
  const application = await Application.findOne(
    {_sid: applicationSid},
    {population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}}
  );
  const body = await sendEmail({
    from: {name: 'Joonca', email: 'hey@joonca.com'},
    to: [{name: 'Olivier Louvignes', email: 'olivier@mgcrea.io'}],
    subject: 'Nouvelle candidature',
    text: 'Hello World',
    html: '<span>Hello World</span>'
  });

  d({body});
  return {ok: 1, n: 1};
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
