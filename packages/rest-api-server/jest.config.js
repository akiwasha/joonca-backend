const {defaults} = require('jest-config');

module.exports = {
  // preset: 'ts-jest',
  testEnvironment: 'node',
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  transform: {
    '^.+\\.(j|t)sx?$': 'babel-jest'
  }
};
