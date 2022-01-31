module.exports = {
  printWidth: 120,
  semi: true,
  singleQuote: true,
  bracketSpacing: false,
  trailingComma: 'none',
  overrides: [
    {
      files: '*.eta',
      options: {parser: 'html'}
    }
  ]
};
