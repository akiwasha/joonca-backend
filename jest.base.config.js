// const {defaults} = require('jest-config');

const IS_CI = process.env.CI || false;

module.exports = {
  // moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  modulePathIgnorePatterns: ['<rootDir>/.*/__mocks__'],
  roots: ['<rootDir>/src/', '<rootDir>/test/'],
  setupFiles: ['dotenv/config', '<rootDir>/test/setup.ts'],
  setupFilesAfterEnv: ['<rootDir>/test/framework.ts'],
  testEnvironment: 'node',
  // testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  // transform: {'^.+\\.(j|t)sx?$': 'babel-jest'},
  // transform: {
  //   '^.+\\.(t|j)sx?$': [
  //     '@swc-node/jest',
  //     {
  //       dynamicImport: true
  //     }
  //   ]
  // },
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
    '^@joonca/([^/]+)$': '<rootDir>/../$1/src',
    '^@mgcrea/([^/]+)$': '<rootDir>/../$1/src',
    // ...(!IS_CI ? {'^@mongozest/([^/]+)$': ['/Users/olivier/Projects/github/mongozest/packages/$1/src']} : {})
  }
  // transform: {
  //   '\\.(mjml)$': '<rootDir>/test/mjmlTransformer.js'
  // }
};
