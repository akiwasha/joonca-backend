import {
  collectionDefaultsPlugin,
  createdByPlugin,
  lastModifiedPlugin,
  populatePlugin,
  schemaCastingPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  shortIdPlugin,
  trimPlugin
} from '@mongozest/plugins';

import {schemaFilePlugin} from '@joonca/core-files';

export default [
  createdByPlugin,
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  schemaFilePlugin,
  populatePlugin,
  [schemaCastingPlugin, {castDecimalsAsFloats: true}],
  trimPlugin
];
