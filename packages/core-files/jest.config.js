// @docs https://kulshekhar.github.io/ts-jest/user/config/
const {defaults} = require('jest-config');
// const {defaults: tsjPreset} = require('ts-jest/presets');
// require('debug-utils').default();
// d(tsjPreset);

module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  globals: {
    'ts-jest': {
      isolatedModules: true
    }
  },
  verbose: true,
  // moduleDirectories: ['node_modules', './../../'],
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  // // resolver: '<rootDir>/../../test/enhanced-resolver.js',
  testMatch: ['**/?(*.)+(spec|test).(j|t)s?(x)'],
  // transformIgnorePatterns: [''],
  transform: {
    '^.+\\.(j|t)sx?$': 'babel-jest'
  }
};
