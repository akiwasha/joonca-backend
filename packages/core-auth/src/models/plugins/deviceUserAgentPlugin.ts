import {Model} from '@mongozest/core';
import {isString} from 'lodash';
import useragent from 'useragent';

const parseUserAgent = (userAgent: string) => useragent.parse(userAgent).toJSON();
const getUserAgentDetails = (userAgent: string): DeviceUserAgent => {
  const {family, major, minor, patch} = parseUserAgent(userAgent);
  return {raw: userAgent, family, version: `${major}.${minor}.${patch}`};
};

export type DeviceUserAgent = {
  raw: string;
  family: string;
  version: string;
};

export type DeviceUserAgentSchema = {
  userAgent: DeviceUserAgent;
};

export const deviceUserAgentPlugin = <TSchema extends DeviceUserAgentSchema>(model: Model<TSchema>): void => {
  model.addSchemaProperties({
    userAgent: {
      bsonType: 'object',
      additionalProperties: false,
      properties: {
        raw: {bsonType: 'string'},
        family: {bsonType: 'string'},
        version: {bsonType: 'string'}
      }
    }
  });
  model.addStatics({
    parseUserAgent
  });
  model.pre('insert', async (_op, insert) => {
    if (insert.userAgent && isString(insert.userAgent)) {
      const {userAgent} = insert;
      insert.userAgent = getUserAgentDetails(userAgent);
    }
  });
  model.pre('update', async (_op, _filter, update) => {
    const setUpdate = update.$set;
    if (setUpdate && setUpdate.userAgent && isString(setUpdate.userAgent)) {
      const {userAgent} = setUpdate;
      Object.assign(setUpdate, {userAgent: getUserAgentDetails(userAgent)});
    }
  });
};
