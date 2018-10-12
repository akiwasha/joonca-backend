// @docs https://github.com/graphql/graphql-js/blob/master/src/validation/validate.js#L57

import {gql} from 'apollo-server-express';
import {buildASTSchema} from 'graphql';
import {validateSDL} from 'graphql/validation/validate';

require('debug-utils').default();

import {mergeAST} from './graphql';

const authorSchema = gql`
  type User {
    id: ID!
    email: String
  }

  type Query {
    user(id: ID!): User
  }
`;

const bookSchema = gql`
  type Book {
    title: String
    author: String
  }

  type Query {
    books: [Book]
  }
`;

test('properly merges two AST Documents', () => {
  const mergedSchemaDocument = mergeAST([authorSchema, bookSchema]);
  d({mergedSchemaDocument});
  const builtSchema = buildASTSchema(mergedSchemaDocument);
});
