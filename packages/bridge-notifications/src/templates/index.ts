import {template} from 'lodash';
// @ts-ignore
import newApplication from './newApplication.mjml';
// @ts-ignore
import acceptedApplication from './acceptedApplication.mjml';
// @ts-ignore
import rejectedApplication from './rejectedApplication.mjml';
// @ts-ignore
import terminatedMission from './terminatedMission.mjml';
// @ts-ignore
import publishedMission from './publishedMission.mjml';
// @ts-ignore
import cancelledMission from './cancelledMission.mjml';
// @ts-ignore
import scheduledMission from './scheduledMission.mjml';

export default {
  newApplication: template(newApplication),
  acceptedApplication: template(acceptedApplication),
  rejectedApplication: template(rejectedApplication),
  terminatedMission: template(terminatedMission),
  publishedMission: template(publishedMission),
  cancelledMission: template(cancelledMission),
  scheduledMission: template(scheduledMission)
};
