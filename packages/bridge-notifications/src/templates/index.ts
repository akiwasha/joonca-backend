import {template} from 'lodash';
// @ts-ignore
import newApplication from './newApplication.mjml';
// @ts-ignore
import acceptedApplication from './acceptedApplication.mjml';
// @ts-ignore
import rejectedApplication from './rejectedApplication.mjml';

export default {
  newApplication: template(newApplication),
  acceptedApplication: template(acceptedApplication),
  rejectedApplication: template(rejectedApplication)
};
