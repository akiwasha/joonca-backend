import {
  collectionDefaultsPlugin,
  createdByPlugin,
  lastModifiedPlugin,
  populationPlugin,
  schemaCastingPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  shortIdPlugin,
  trimPlugin
} from '@mongozest/plugins';

import {schemaFilePlugin} from '@joonca/core-files';

export const defaultPlugins = [
  createdByPlugin,
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  schemaFilePlugin,
  populationPlugin,
  [schemaCastingPlugin, {castDecimalsAsFloats: true}],
  trimPlugin
];
