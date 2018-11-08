import {
  lastModifiedPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  collectionDefaultsPlugin,
  shortIdPlugin
} from '@mgcrea/mongozest';

export default [
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin
];
