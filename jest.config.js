const {defaults} = require('jest-config');
require('debug-utils').default();

module.exports = {
  // modulePathIgnorePatterns: ['<rootDir>/build', '<rootDir>/lib'],
  // resolver: '<rootDir>/test/enhanced-resolver.js',
  // setupTestFrameworkScriptFile: './test/setupFramework.js',
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  projects: ['<rootDir>/packages/*'],
  setupFiles: ['<rootDir>/test/setup.js'],
  testEnvironment: 'node',
  testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  testPathIgnorePatterns: ['/node_modules/', '/build/', '/lib/'],
  transform: {'^.+\\.(j|t)sx?$': 'babel-jest'},
  transformIgnorePatterns: ['/node_modules/', '/build/', '/lib/']
};
