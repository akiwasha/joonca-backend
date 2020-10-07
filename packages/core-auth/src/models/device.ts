import {Device, DeviceApplication, DeviceNotification, DeviceSystem} from '@joonca/typings';
import {JsonSchema, Model, Schema} from '@mongozest/core';
import {deviceCheckInBehavior} from './behaviors';
import {defaultPlugins, deviceUserAgentPlugin} from './plugins';

const deviceSystemSchema: JsonSchema<DeviceSystem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string'},
    version: {bsonType: 'string'},
    locale: {bsonType: 'string'},
    timezone: {bsonType: 'string'}
  }
};

const deviceApplicationSchema: JsonSchema<DeviceApplication> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    name: {bsonType: 'string'},
    bundleId: {bsonType: 'string'},
    version: {bsonType: 'string'},
    buildNumber: {bsonType: 'string'}
  }
};

const deviceNotificationsSchema: JsonSchema<DeviceNotification> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    hasPrompted: {bsonType: 'bool'},
    isEnabled: {bsonType: 'bool'},
    pushToken: {bsonType: 'string'},
    userId: {bsonType: 'string'}
  }
};

const plugins = [deviceUserAgentPlugin, deviceCheckInBehavior, ...defaultPlugins];

export default class DeviceModel extends Model<Device> {
  static modelName = 'Device';
  static schema: Schema<Device> = {
    udid: {bsonType: 'string', required: true, index: {unique: true}},
    name: {bsonType: 'string'},
    brand: {bsonType: 'string'},
    model: {bsonType: 'string'},
    manufacturer: {bsonType: 'string'},
    isEmulator: {bsonType: 'bool'},
    isTablet: {bsonType: 'bool'},
    hasNotch: {bsonType: 'bool'},
    lastSeenAt: {bsonType: 'date', default: (): Date => new Date()},
    system: deviceSystemSchema,
    application: deviceApplicationSchema,
    notifications: deviceNotificationsSchema,
    isBlocked: {bsonType: 'bool', default: false}
  };
  static plugins = plugins;
}
