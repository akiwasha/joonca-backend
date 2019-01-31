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
// const StartServerPlugin = require('start-server-webpack-plugin');
const NodemonPlugin = require('nodemon-webpack-plugin');

const Dotenv = require('dotenv-webpack');
const babelrc = require('./babel.config.js');

const monorepoSrcResolver = {
  apply(resolver) {
    const target = resolver.ensureHook('resolve');
    resolver.getHook('described-resolve').tapAsync(this.constructor.name, (request, context, callback) => {
      const {path: innerPath, request: innerRequest} = request;
      if (innerRequest.startsWith('src/')) {
        const newInnerRequest = `${innerPath.split('src/')[0]}${innerRequest}`;
        const newRequest = {...request, request: newInnerRequest};
        const message = `aliased with mapping: '${innerRequest}' to '${newInnerRequest}'`;
        return resolver.doResolve(target, newRequest, message, context, callback);
      }
      return callback();
    });
  }
};

module.exports = {
  mode: 'development',
  devtool: 'cheap-module-source-map',
  entry: {
    'dev-server': ['webpack/hot/poll?1000', './packages/dev-server/src/index']
    // 'auth-server': ['webpack/hot/poll?1000', './packages/auth-server/src/index'],
    // 'storage-server': ['webpack/hot/poll?1000', './packages/storage-server/src/index'],
    // 'api-server': ['webpack/hot/poll?1000', './packages/api-server/src/index']
    // 'queue-server': ['webpack/hot/poll?1000', './packages/queue-server/src/index']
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
    // plugins: [monorepoSrcResolver]
  },
  externals: [
    nodeExternals({
      whitelist: ['webpack/hot/poll?1000', /^@mgcrea\//, /^@mongozest\//, /^@joonca\//]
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
    // new StartServerPlugin({
    //   name: `packages/dev-server/build/index.js`,
    //   args: [`.build/packages/dev-server/build`, 'start', '--dev'],
    //   nodeArgs: ['--inspect=9222']
    // }),
    new NodemonPlugin({
      /// Arguments to pass to the script being watched.
      // args: ['start'],
      args: ['start', '--dev'],
      // What to watch.
      // watch: path.resolve('./dist'),
      ignore: ['*.js.map'],
      verbose: true,
      nodeArgs: ['--inspect=9222'],
      // If using more than one entry, you can specify
      // which output file will be restarted.
      // script: './dist/server.js',
      // Extensions to watch
      ext: 'js,ts,json'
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
