import {User} from '@joonca/typings';
import {Model, ObjectId, Schema} from '@mongozest/core';
import {caseTransformPlugin} from '@mongozest/plugins';
import validator from 'validator';
import {
  clientSignUpBehavior,
  userLifecycleBehavior,
  userLogInBehavior,
  userOrganizationBehavior,
  workerSignUpBehavior
} from './behaviors';
import {defaultPlugins, hashPasswordPlugin} from './plugins';

const {isEmail, isMobilePhone} = validator;
export const isTestMobilePhone = (value: string): boolean => /^(\+?33|0)93462\d{4}$/.test(value);
// when a user wants to delete his account we actually add a prefix to his phone number so he can't use it anymore
export const isDeletedMobilePhone = (value: string): boolean => /^(9999)(\+)/gm.test(value);
const isValidMobilePhone = (value: string): boolean =>
  isTestMobilePhone(value) || isMobilePhone(value, 'fr-FR') || isDeletedMobilePhone(value);

const {JOONCA_ROOT_PASSWORD = 'pocus'} = process.env;

const schema: Schema<User> = {
  username: {bsonType: 'string', required: true, minLength: 1, index: {unique: true}},
  avatar: {bsonType: 'string', file: true},
  firstName: {bsonType: 'string', required: false, caseTransform: ['lowerCase', 'startCase']},
  lastName: {bsonType: 'string', required: false, caseTransform: ['lowerCase', 'startCase']},
  // password: {bsonType: 'string', pattern, minLength: 60, maxLength: 60, select: false},
  passwordExpiresAt: {bsonType: 'date'},
  isBlocked: {bsonType: 'bool', default: false},
  isVerified: {bsonType: 'bool', default: false},
  verificationCode: {bsonType: 'string', pattern: '^\\d{4}$', select: false},
  verificationCodeDate: {bsonType: 'date'},
  verificationAttempts: {bsonType: 'int', default: 0},
  verificationAttemptDate: {bsonType: 'date'},
  verifiedAt: {bsonType: 'date'},
  email: {
    bsonType: 'string',
    required: false,
    pattern: '^.+@.+$',
    validate: [isEmail, 'invalid email']
  },
  isEmailVerified: {bsonType: 'bool', default: false, required: false}, // for users with role === 'worker' only
  emailVerifiedAt: {bsonType: 'date', required: false}, // for users with role === 'worker' only
  phoneNumber: {
    bsonType: 'string',
    required: false,
    pattern: '^(\\+?33|0)[1234567]\\d{8}|(\\+?33|0)93462\\d{4}$|^(9999)(\\+)', // 093462 is the testing prefix, 9999 is the deleted number prefix
    validate: [isValidMobilePhone, 'invalid phone number']
  },
  role: {bsonType: 'string', required: true, enum: ['admin', 'worker', 'client']},
  groups: {
    bsonType: 'array',
    items: {bsonType: 'objectId'}
  },
  devices: {
    bsonType: 'array',
    items: {bsonType: 'objectId', ref: 'Device'}
  },
  worker: {
    bsonType: 'objectId',
    ref: 'Worker'
  }
};

const plugins = [
  hashPasswordPlugin,
  caseTransformPlugin,
  workerSignUpBehavior,
  clientSignUpBehavior,
  userLogInBehavior,
  userLifecycleBehavior,
  userOrganizationBehavior,
  ...defaultPlugins
];

const defaults = [
  {
    username: 'olivier@mgcrea.io',
    email: 'olivier@mgcrea.io',
    firstName: 'Olivier',
    lastName: 'Louvignes',
    password: JOONCA_ROOT_PASSWORD,
    role: 'admin',
    isVerified: true
  }
];

export const JOONCA_USER_ID = ObjectId.createFromHexString('5c6ee2069e30849e2332c70e');

export default class UserModel extends Model<User> {
  static modelName = 'User';
  static schema = schema;
  static plugins = plugins;
  static defaults = defaults;
}
