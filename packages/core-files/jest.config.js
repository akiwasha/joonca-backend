const {defaults} = require('jest-config');

module.exports = {
  // preset: 'ts-jest',
  testEnvironment: 'node',
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  // resolver: '<rootDir>/../../test/enhanced-resolver.js',
  testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  transformIgnorePatterns: ['node_modules'],
  transform: {
    '^.+\\.(j|t)sx?$': 'babel-jest'
  }
};
