// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model} from '@mgcrea/mongozest';
import {isEmail, isMobilePhone} from 'validator';

import deviceCheckInBehavior from './behaviors/deviceCheckInBehavior';
import userAgentPlugin from './plugins/userAgentPlugin';
import defaultPlugins from './plugins/defaultPlugins';

const systemSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string'},
    version: {bsonType: 'string'},
    locale: {bsonType: 'string'},
    timezone: {bsonType: 'string'}
  }
};

const applicationSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string'},
    bundleId: {bsonType: 'string'},
    version: {bsonType: 'string'},
    buildNumber: {bsonType: 'string'}
  }
};

const notificationsSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    hasPrompted: {bsonType: 'bool'},
    isEnabled: {bsonType: 'bool'},
    pushToken: {bsonType: 'string'},
    userId: {bsonType: 'string'}
  }
};

export default class Device extends Model {
  static modelName = 'Device';
  static schema = {
    udid: {bsonType: 'string', required: true, index: {unique: true}},
    name: {bsonType: 'string'},
    brand: {bsonType: 'string'},
    model: {bsonType: 'string'},
    manufacturer: {bsonType: 'string'},
    isEmulator: {bsonType: 'bool'},
    isTablet: {bsonType: 'bool'},
    hasNotch: {bsonType: 'bool'},
    lastSeenAt: {bsonType: 'date', default: Date.now},
    system: systemSchema,
    application: applicationSchema,
    notifications: notificationsSchema,
    isBlocked: {bsonType: 'bool', default: false}
  };
  static plugins = [userAgentPlugin, deviceCheckInBehavior, ...defaultPlugins];
}
