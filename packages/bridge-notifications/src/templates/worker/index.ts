/* eslint-disable @typescript-eslint/ban-ts-comment */
import {template} from 'lodash';
// @ts-ignore
import cancelledMission from './cancelledMission.mjml';
// @ts-ignore
import scheduledApplication from './scheduledApplication.mjml';
// @ts-ignore
import acceptedApplication from './acceptedApplication.mjml';
// @ts-ignore
import queuedApplication from './queuedApplication.mjml';
// @ts-ignore
import rejectedApplication from './rejectedApplication.mjml';
// @ts-ignore
import scheduledMission from './scheduledMission.mjml';
// @ts-ignore
import rescheduledMission from './rescheduledMission.mjml';
// @ts-ignore
import submittedTimesheet from './submittedTimesheet.mjml';

export default {
  cancelledMission: template(cancelledMission),
  acceptedApplication: template(acceptedApplication),
  queuedApplication: template(queuedApplication),
  rejectedApplication: template(rejectedApplication),
  scheduledApplication: template(scheduledApplication),
  scheduledMission: template(scheduledMission),
  rescheduledMission: template(rescheduledMission),
  submittedTimesheet: template(submittedTimesheet)
};
