import {ApolloServer} from 'apollo-server-express';
import log from '@core/utils-logger';

import resolvers from './resolvers';
import typeDefs from './typeDefs';

const formatError = (err: Error) => {
  d(err);
  log.error(err);
  return err;
};
const formatResponse = (res: Object) => {
  log.debug('graphQL response: %j', res);
  return res;
};

const server = new ApolloServer({typeDefs, resolvers, formatError, formatResponse});

export default server;
