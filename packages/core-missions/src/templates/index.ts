import {template} from 'lodash';
// @ts-ignore
import invoice from './invoice.mjml';

export default {
  invoice: template(invoice)
};
