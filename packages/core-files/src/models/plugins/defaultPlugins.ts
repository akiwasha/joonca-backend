import {
  createdByPlugin,
  lastModifiedPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaCastingPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  collectionDefaultsPlugin,
  shortIdPlugin
} from '@mongozest/plugins';

export default [
  createdByPlugin,
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  [schemaCastingPlugin, {castDecimalsAsFloats: true}]
];
