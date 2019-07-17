import {template} from 'lodash';

// @ts-ignore
import cancelledMission from './cancelledMission.mjml';
// @ts-ignore
import newApplication from './newApplication.mjml';
// @ts-ignore
import publishedMission from './publishedMission.mjml';
// @ts-ignore
import terminatedMission from './terminatedMission.mjml';

export default {
  cancelledMission: template(cancelledMission),
  newApplication: template(newApplication),
  publishedMission: template(publishedMission),
  terminatedMission: template(terminatedMission)
};
