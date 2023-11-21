import {Customer} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {addressSchema} from './schemas';
import {defaultPlugins} from './plugins';

const schema: Schema<Customer> = {
  organization: {bsonType: 'objectId', required: true, ref: 'Organization', index: {unique: false}},
  name: {bsonType: 'string', required: true},
  address: addressSchema
};

const plugins = [...defaultPlugins];

export default class CustomerModel extends Model<Customer> {
  static modelName = 'Customer';
  static schema = schema;
  static plugins = plugins;
}
