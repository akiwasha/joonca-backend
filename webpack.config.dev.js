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
const babelrc = require('./.babelrc');

babelrc.presets[0][1].modules = false;

module.exports = {
  mode: 'development',
  devtool: 'cheap-module-source-map',
  entry: {
    core: ['webpack/hot/poll?1000', './packages/core-api/src/index'],
    other: ['webpack/hot/poll?1000', './packages/other-api/src/index']
  },
  watch: true,
  target: 'node',
  resolve: {
    extensions: ['.ts', '.js'],
    modules: ['src', 'node_modules']
  },
  externals: [
    nodeExternals({
      whitelist: ['webpack/hot/poll?1000', /^@core\//]
    })
  ],
  module: {
    rules: [
      {
        test: /\.(js|ts)$/,
        use: {loader: 'babel-loader', options: babelrc},
        exclude: /node_modules/
      }
    ]
  },
  plugins: [
    new StartServerPlugin({name: 'core.js', nodeArgs: ['--inspect=9222']}),
    new webpack.NamedModulesPlugin(),
    new webpack.HotModuleReplacementPlugin(),
    new webpack.BannerPlugin({banner: 'require("source-map-support").install();', raw: true, entryOnly: false})
  ],
  optimization: {
    noEmitOnErrors: true
  },
  output: {
    pathinfo: true,
    path: path.join(__dirname, '.build'),
    filename: '[name].js'
  }
};
