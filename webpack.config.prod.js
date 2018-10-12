const webpack = require('webpack');
const path = require('path');
const nodeExternals = require('webpack-node-externals');
const StartServerPlugin = require('start-server-webpack-plugin');
const UglifyJsPlugin = require('uglifyjs-webpack-plugin');
const babelrc = require('./.babelrc');

babelrc.presets[0][1].modules = false;

module.exports = {
  mode: 'production',
  devtool: 'source-map',
  entry: ['./packages/core-api/src/index'],
  watch: false,
  target: 'node',
  resolve: {
    modules: ['src', 'node_modules']
  },
  externals: [
    nodeExternals({
      whitelist: [/^@core\//]
    })
  ],
  module: {
    rules: [
      // Process application JS with Babel.
      {
        test: /\.js?$/,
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
    new webpack.NamedModulesPlugin(),
    new webpack.NoEmitOnErrorsPlugin(),
    new webpack.BannerPlugin({banner: 'require("source-map-support").install();', raw: true, entryOnly: false})
  ],
  optimization: {
    minimize: false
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
    filename: 'server.js'
  }
};
