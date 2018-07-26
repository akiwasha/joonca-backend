module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: {
          node: 'current'
        },
        loose: true
      }
    ]
  ],
  plugins: [
    '@babel/plugin-transform-typescript',
    ['@babel/plugin-proposal-class-properties', {loose: true}],
    '@babel/plugin-proposal-optional-chaining',
    '@babel/plugin-proposal-object-rest-spread',
    '@babel/plugin-transform-runtime'
  ]
};
