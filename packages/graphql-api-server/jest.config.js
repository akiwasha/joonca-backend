const {defaults} = require('jest-config');

module.exports = {
  testEnvironment: 'node',
  moduleFileExtensions: [...defaults.moduleFileExtensions, 'ts', 'tsx'],
  transform: {
    '^.+\\.(j|t)sx?$': 'babel-jest'
  }
};
