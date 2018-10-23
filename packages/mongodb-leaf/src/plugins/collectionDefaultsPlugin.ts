export default function lastModifiedPlugin(model, options) {
  model.post('initialize', async () => {
    const {defaults} = model.constructor;
    // Only if the collection is empty!
    if (defaults.length) {
      const count = await model.collection.estimatedDocumentCount({maxTimeMS: 50});
      if (!count) {
        await model.insertMany(defaults);
      }
    }
  });
}
