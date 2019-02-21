module.exports = {
  presets: [
    ['@babel/preset-typescript', {allExtensions: true}],
    [
      '@babel/preset-env',
      {
        targets: {
          node: '6'
        },
        loose: true
      }
    ]
  ],
  plugins: [
    [
      'babel-plugin-module-name-mapper',
      {
        moduleNameMapper: {
          '^src/(.*)': '<pkgDir>/src/$1'
        }
      }
    ],
    'transform-mjml-import-to-string',
    ['@babel/plugin-proposal-class-properties', {loose: true}],
    '@babel/plugin-proposal-optional-chaining',
    '@babel/plugin-proposal-object-rest-spread',
    '@babel/plugin-transform-runtime'
  ],
  babelrcRoots: ['./packages/*']
};
