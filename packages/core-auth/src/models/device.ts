// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model} from '@mgcrea/mongozest';
import {isEmail, isMobilePhone} from 'validator';

import defaultPlugins from './plugins/defaultPlugins';

export default class Device extends Model {
  static modelName = 'Device';
  static schema = {
    udid: {bsonType: 'string', required: true, index: {unique: true}}
  };
  static plugins = [...defaultPlugins];
}
