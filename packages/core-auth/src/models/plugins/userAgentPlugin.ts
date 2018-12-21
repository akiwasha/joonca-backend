// import createError from 'http-errors';
import {Model} from '@mgcrea/mongozest';
import useragent from 'useragent';

const parseUserAgent = (userAgent: string) => useragent.parse(userAgent).toJSON();
const getUserAgentDetails = (userAgent: string) => {
  const {family, major, minor, patch} = parseUserAgent(userAgent);
  return {raw: userAgent, family, version: `${major}.${minor}.${patch}`};
};

export default function userAgent(model: Model) {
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
  model.pre('insert', async (insert: T) => {
    if (insert.userAgent) {
      const {userAgent} = insert;
      insert.userAgent = getUserAgentDetails(userAgent);
    }
  });
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.userAgent) {
      const {userAgent} = update.$set;
      update.$set.userAgent = getUserAgentDetails(userAgent);
    }
  });
}
