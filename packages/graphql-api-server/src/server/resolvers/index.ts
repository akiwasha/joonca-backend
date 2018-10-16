import {GraphQLDate, GraphQLTime, GraphQLDateTime} from 'graphql-iso-date';

const scalarResolvers = {
  GraphQLDate,
  GraphQLTime,
  GraphQLDateTime
};

// This is a (sample) collection of books we'll be able to query
// the GraphQL server for.  A more complete example might fetch
// from an existing data source like a REST API or database.
const books = [
  {
    title: 'Harry Potter and the Chamber of Secrets 3',
    author: 'J.K. Rowling'
  },
  {
    title: 'Jurassic Park',
    author: 'Michael Crichton'
  }
];

const users = [
  {
    email: 'olouvignes@gmail.com',
    location: {latitude: 1.5, longitude: 0.5}
  },
  {
    email: 'juherpin@gmail.com',
    location: {latitude: 1.5, longitude: 0.5}
  }
];

// Resolvers define the technique for fetching the types in the
// schema.  We'll retrieve books from the "books" array above.
const resolvers = {
  ...scalarResolvers,
  Query: {
    books: async (_source, _args, {dataSources, ...otherContext}) => {
      // throw new Error('This is generic error');
      const {mongo} = dataSources;
      return await mongo.collection('books').find({});
      // return books;
    },
    users: async (_source, _args, {dataSources}) => {
      d(dataSources);
      // throw new Error('This is generic error');
      return users;
    }
  },
  Mutation: {
    createUser(root, args, context, info) {
      // d({root, args, context, info});
      d({args});
      return {id: '123', ...args.data};
    }
  }
};

/*
 Query: {
    movie: async (_source, { id }, { dataSources }) => {
      return dataSources.moviesAPI.getMovie(id);
    },
    mostViewedMovies: async (_source, _args, { dataSources }) => {
      return dataSources.moviesAPI.getMostViewedMovies();
    },
    favorites: async (_source, _args, { dataSources }) => {
      return dataSources.personalizationAPI.getFavorites();
    },
  },
  */

export default resolvers;
