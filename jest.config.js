const {defaults} = require('jest-config');
require('debug-utils').default();

module.exports = {
  testEnvironment: 'node',
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  modulePathIgnorePatterns: ['<rootDir>/build'],
  projects: ['<rootDir>/packages/*'],
  // resolver: '<rootDir>/test/enhanced-resolver.js',
  // setupFiles: ['<rootDir>/test/setup.js'],
  // setupTestFrameworkScriptFile: './test/setupFramework.js',
  testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  transform: {
    '^.+\\.(j|t)sx?$': 'babel-jest'
  },
  transformIgnorePatterns: []
};
