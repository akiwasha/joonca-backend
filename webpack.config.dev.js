/*
import nodeExternals from 'webpack-node-externals'

const config = {
  target: 'node',
  externals: [nodeExternals()],
  entry: {
    'src/index': './src/index.js',
    'test/index': './test/index.js'
  },
  output: {
    path: __dirname,
    filename: '[name].bundle.js',
    libraryTarget: 'commonjs2'
  },
  module: {
    rules: [{
      test: /\.js$/,
      use: {
        loader: 'babel-loader',
        options: {
          presets: [
            ['env', {
              'targets': {
                'node': 'current'
              }
            }]
          ]
        }
      }
    }]
  }
}

export default [config]
*/

const webpack = require('webpack');
const path = require('path');
const nodeExternals = require('webpack-node-externals');
const StartServerPlugin = require('start-server-webpack-plugin');
const Dotenv = require('dotenv-webpack');
const babelrc = require('./babel.config.js');

// require('debug-utils').install();
// dd(process.argv);
const START_PACKAGE = process.env.START_PACKAGE ? `${process.env.START_PACKAGE}-server` : 'auth-server';

module.exports = {
  mode: 'development',
  devtool: 'cheap-module-source-map',
  entry: {
    'auth-server': ['webpack/hot/poll?1000', './packages/auth-server/src/index'],
    'storage-server': ['webpack/hot/poll?1000', './packages/storage-server/src/index'],
    'rest-api-server': ['webpack/hot/poll?1000', './packages/rest-api-server/src/index']
  },
  watch: true,
  target: 'node',
  node: {
    __filename: true,
    __dirname: true
  },
  resolve: {
    extensions: ['.ts', '.js'],
    modules: ['src', 'node_modules'],
    mainFields: ['module', 'main']
    // alias: {
    //   '@joonca': path.resolve(__dirname, 'packages/$1/src')
    // }
  },
  externals: [
    nodeExternals({
      whitelist: ['webpack/hot/poll?1000', /^@mgcrea\//, /^@joonca\//]
    })
    // nodeExternals({
    //   modulesDir: path.resolve(__dirname, '../../node_modules')
    // })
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
    new StartServerPlugin({
      name: `packages/${START_PACKAGE}/build/index.js`,
      args: [`.build/packages/${START_PACKAGE}/build`, 'start'],
      nodeArgs: ['--inspect=9222']
    }),
    new webpack.HotModuleReplacementPlugin(),
    new webpack.BannerPlugin({
      banner: ['require("source-map-support").install();', 'require("debug-utils").default();'].join(''),
      raw: true,
      entryOnly: true
    }),
    new Dotenv()
  ],
  optimization: {
    minimize: false,
    namedModules: true,
    noEmitOnErrors: true
  },
  output: {
    pathinfo: true,
    path: path.join(__dirname, '.build'),
    filename: 'packages/[name]/build/index.js'
  }
};
