import {template} from 'lodash';
// @ts-ignore
import invoice from './invoice.mjml';
// @ts-ignore
import orderForm from './orderForm.mjml';

export default {
  invoice: template(invoice),
  orderForm: template(orderForm)
};
