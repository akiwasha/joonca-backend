const {NodeJsInputFileSystem, CachedInputFileSystem, ResolverFactory} = require('enhanced-resolve');
require('debug-utils').default();

const resolver = ResolverFactory.createResolver({
  fileSystem: new CachedInputFileSystem(new NodeJsInputFileSystem(), 4000),
  useSyncFileSystemCalls: true,
  // add module to mainFields so we don't need to build local packages before testing
  // modules: ['packages'],
  mainFields: ['module', 'main']
});

module.exports = function(value, options) {
  try {
    const res = resolver.resolveSync({}, options.basedir, value);
  } catch (err) {
    dd(err);
  }
  if (!res) dd(res);
  return res;
};
