import {template} from 'lodash';

// @ts-expect-error mjml
import cancelledMission from './cancelledMission.mjml';
// @ts-expect-error mjml
import newApplication from './newApplication.mjml';
// @ts-expect-error mjml
import publishedMission from './publishedMission.mjml';
// @ts-expect-error mjml
import terminatedMission from './terminatedMission.mjml';
// @ts-expect-error mjml
import verificationCode from './verificationCode.mjml';

export default {
  cancelledMission: template(cancelledMission),
  newApplication: template(newApplication),
  publishedMission: template(publishedMission),
  terminatedMission: template(terminatedMission),
  verificationCode: template(verificationCode)
};
