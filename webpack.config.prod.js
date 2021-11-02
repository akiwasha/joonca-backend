/* eslint-disable @typescript-eslint/no-var-requires */

const webpack = require('webpack');
const path = require('path');
const nodeExternals = require('webpack-node-externals');
const CopyWebpackPlugin = require('copy-webpack-plugin');
// const StartServerPlugin = require('start-server-webpack-plugin');
// const UglifyJsPlugin = require('uglifyjs-webpack-plugin');
const babelrc = require('./babel.config.js');
const {name, version, icon} = require('./package.json');
const commitHash = require('child_process').execSync("git rev-parse --short HEAD | tr -d '\n'").toString();
const commitDate = require('child_process').execSync('git --no-pager log -1 --format="%ai"').toString();

// const monorepoSrcResolver = {
//   apply(resolver) {
//     const target = resolver.ensureHook('resolve');
//     resolver.getHook('described-resolve').tapAsync(this.constructor.name, (request, context, callback) => {
//       const {path: innerPath, request: innerRequest} = request;
//       if (innerRequest.startsWith('src/')) {
//         const newInnerRequest = `${innerPath.split('src/')[0]}${innerRequest}`;
//         const newRequest = {...request, request: newInnerRequest};
//         const message = `aliased with mapping: '${innerRequest}' to '${newInnerRequest}'`;
//         return resolver.doResolve(target, newRequest, message, context, callback);
//       }
//       return callback();
//     });
//   }
// };

module.exports = {
  mode: 'production',
  devtool: 'source-map',
  entry: {
    'api-server': ['./packages/api-server/src/index'],
    'auth-server': ['./packages/auth-server/src/index'],
    'storage-server': ['./packages/storage-server/src/index'],
    'queue-server': ['./packages/queue-server/src/index']
  },
  watch: false,
  target: 'node',
  node: {
    __filename: true,
    __dirname: true
  },
  resolve: {
    extensions: ['.ts', '.js'],
    modules: ['src', 'node_modules']
    // plugins: [monorepoSrcResolver]
  },
  externals: [
    nodeExternals({
      allowlist: [/^@mgcrea\//, /^@mongozest\//, /^@joonca\//]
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
    new webpack.DefinePlugin({
      'global.__PACKAGE_NAME__': JSON.stringify(name),
      'global.__PACKAGE_VERSION__': JSON.stringify(version),
      'global.__GIT_COMMIT_HASH__': JSON.stringify(commitHash),
      'global.__GIT_COMMIT_DATE__': JSON.stringify(new Date(commitDate).toISOString()),
      'global.__BUILD_DATE__': JSON.stringify(new Date().toISOString()),
      'global.__PACKAGE_ICON__': JSON.stringify(icon)
    }),
    new webpack.BannerPlugin({
      banner: ['require("source-map-support").install();', 'require("debug-utils").install();'].join(''),
      raw: true,
      entryOnly: false
    }),
    new CopyWebpackPlugin({
      patterns: [
        // {from: 'packages/**/*.mjml', to: '.'},
        {from: 'packages/*-server/public/*', to: '.'},
        {from: 'packages/bridge-ivalis/src/api/ivalis-erp/wsdl/*.xml', to: '.'},
        {from: 'packages/*-server/tmp/.gitkeep', to: '.'}
      ]
    })
  ],
  optimization: {
    minimize: false,
    namedModules: true,
    noEmitOnErrors: true,
    nodeEnv: false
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
    filename: 'packages/[name]/build/index.js'
  }
};
