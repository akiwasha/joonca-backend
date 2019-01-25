const {defaults} = require('jest-config');

module.exports = {
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  modulePathIgnorePatterns: ['<rootDir>/.*/__mocks__'],
  setupTestFrameworkScriptFile: '<rootDir>/test/framework.ts',
  roots: ['<rootDir>/src/', '<rootDir>/test/'],
  setupFiles: ['<rootDir>/test/setup.ts'],
  testEnvironment: 'node',
  testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  transform: {'^.+\\.(j|t)sx?$': 'babel-jest'},
  moduleNameMapper: {
    '^src/(.*)': '<rootDir>/src/$1',
    '^@joonca/(.*)': '<rootDir>/../$1/src',
    '^@mongozest/(.*)': '<rootDir>/../mongozest-$1/src',
    '^@mgcrea/(.*)': '<rootDir>/../$1/src'
  }
};
