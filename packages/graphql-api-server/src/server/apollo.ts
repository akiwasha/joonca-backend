import {ApolloServer} from 'apollo-server-express';
import log from '@joonca/utils-logger';

import resolvers from './resolvers';
import directives from './directives';
import typeDefs from './typeDefs';

import MongoDatasource from './datasources/mongo';

const formatError = (err: Error) => {
  d(err); // tslint:disable-line
  log.error(err);
  return err;
};
const formatResponse = (res: Object) => {
  log.debug('graphQL response: %j', res);
  return res;
};
const dataSources = () => ({
  mongo: new MongoDatasource()
});

const server = new ApolloServer({typeDefs, directives, resolvers, dataSources, formatError, formatResponse});

export default server;
