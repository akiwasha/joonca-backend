const webpack = require('webpack');
const path = require('path');
const fs = require('fs');
const nodeExternals = require('webpack-node-externals');
const StartServerPlugin = require('start-server-webpack-plugin');
const UglifyJsPlugin = require('uglifyjs-webpack-plugin');
const babelrc = JSON.parse(fs.readFileSync('./.babelrc'));

// babelrc.presets[0][1].modules = false;

module.exports = {
  mode: 'production',
  devtool: 'source-map',
  entry: {
    auth: ['./packages/auth-server/src/index'],
    storage: ['./packages/storage-server/src/index'],
    graphqlApi: ['./packages/graphql-api-server/src/index'],
    restApi: ['./packages/rest-api-server/src/index']
  },
  watch: false,
  target: 'node',
  resolve: {
    extensions: ['.ts', '.js'],
    modules: ['src', 'node_modules']
  },
  externals: [
    nodeExternals({
      whitelist: [/^@mgcrea\//, /^@joonca\//]
    })
  ],
  module: {
    rules: [
      // Process application JS with Babel.
      {
        test: /\.(js|ts)$/,
        use: {loader: 'babel-loader', options: babelrc},
        exclude: [/[/\\\\]node_modules[/\\\\]/]
      },
      // The GraphQL loader preprocesses GraphQL queries in .graphql files.
      {
        test: /\.(graphql|gql)$/,
        loader: 'graphql-tag/loader'
      }
    ]
  },
  plugins: [
    new webpack.BannerPlugin({
      banner: [
        'require("source-map-support").install();',
        'require("debug-utils").default();'
      ].join(''),
      raw: true,
      entryOnly: false
    })
  ],
  optimization: {
    minimize: false,
    namedModules: true,
    noEmitOnErrors: true
    // minimizer: [
    //   new UglifyJsPlugin({
    //     // Compression specific options
    //     uglifyOptions: {
    //       // Eliminate comments
    //       comments: false,
    //       compress: {
    //         // remove warnings
    //         warnings: false,
    //         // Drop console statements
    //         drop_console: false
    //       }
    //     }
    //   })
    // ]
  },
  output: {
    pathinfo: true,
    path: path.join(__dirname, 'build'),
    filename: '[name].bundle.js'
  }
};
