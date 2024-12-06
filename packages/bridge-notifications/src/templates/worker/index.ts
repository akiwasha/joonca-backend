/* eslint-disable @typescript-eslint/ban-ts-comment */
import {template} from 'lodash';
// @ts-ignore
import cancelledEnrollment from './cancelledEnrollment.mjml';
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
import revertedApplication from './revertedApplication.mjml';
// @ts-ignore
import submittedTimesheet from './submittedTimesheet.mjml';
// @ts-ignore
import emailVerification from './emailVerification.mjml';
// @ts-ignore
import unconfirmedApplication from './unconfirmedApplication.mjml';

export default {
  acceptedApplication: template(acceptedApplication),
  cancelledEnrollment: template(cancelledEnrollment),
  cancelledMission: template(cancelledMission),
  queuedApplication: template(queuedApplication),
  rejectedApplication: template(rejectedApplication),
  rescheduledMission: template(rescheduledMission),
  revertedApplication: template(revertedApplication),
  scheduledApplication: template(scheduledApplication),
  scheduledMission: template(scheduledMission),
  submittedTimesheet: template(submittedTimesheet),
  emailVerification: template(emailVerification),
  unconfirmedApplication: template(unconfirmedApplication)
};
