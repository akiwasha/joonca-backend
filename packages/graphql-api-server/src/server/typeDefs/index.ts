import {gql} from 'apollo-server-express';
// import {concatAST, extendSchema} from 'graphql/utilities';
// import {GraphQLSchema} from 'graphql';
import {mergeAST} from 'utils/graphql';

import bookSchema from './book.gql';
import locationSchema from './location.gql';
import userSchema from './user.gql';

const scalars = gql`
  scalar GraphQLDate
  scalar GraphQLTime
  scalar GraphQLDateTime
`;

export default mergeAST([scalars, bookSchema, locationSchema, userSchema]);
