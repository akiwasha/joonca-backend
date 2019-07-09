import {Model} from '@mgcrea/mongozest';
import {has, get, set, isString, isUndefined} from 'lodash';
import {FilterQuery, UpdateQuery} from 'mongodb';
import createError from 'http-errors';

// Handle schema defaults
export default function schemaFilePlugin<TSchema>(model: Model<TSchema>) {
  // const {collectionName} = model;
  const propsWithFile: Map<string, any> = new Map();
  model.post('initialize:property', (prop: {[s: string]: any} | string, path: string) => {
    if (isString(prop) || isUndefined(prop.file)) {
      return;
    }
    propsWithFile.set(path, prop.file);
    // would require preHooks zIndexes (to execute after)
    // prop.bsonType = 'boolean';
    // prop.validate = [isURL, 'invalid url'];
  });

  // Handle document insertion
  model.post('insert', async (insert: TSchema, options, operation) => {
    if (!propsWithFile.size) {
      return;
    }
    const {ops} = operation.get('result');
    const inserted = ops[0];
    const {_id, _sid} = inserted;
    const propsWithFileArray = Array.from(propsWithFile.entries());
    await propsWithFileArray.reduce(async (promiseSoFar, entry) => {
      const soFar = await promiseSoFar;
      const [path, options] = entry;
      if (has(insert, path)) {
        const uri = get(insert, path).split('?')[0];
        const File = model.otherModel('File');
        // Activate pending file
        // @TODO http request to storage service!
        const {uri: nextUri, createdAt} = await File.activate({uri}, {id: _sid});
        // Update local uri ref accordingly (@TODO use populated _ids?)
        const docUri = `${nextUri}?t=${createdAt.getTime()}`;
        await model.updateOne({_id}, {$set: {[path]: docUri}});
        set(inserted, path, docUri);
      }
      return soFar;
    }, Promise.resolve());
  });

  model.post(
    'updateOne',
    async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema, options, operation) => {
      if (!propsWithFile.size) {
        return;
      }
      const result = operation.get('result');
      const propsWithFileArray = Array.from(propsWithFile.entries());
      await propsWithFileArray.reduce(async (promiseSoFar, entry) => {
        const soFar = await promiseSoFar;
        const [path, options] = entry;
        if (has(update.$set, path)) {
          const uri = get(update.$set, path).split('?')[0];
          const File = model.otherModel('File');
          // Activate pending file
          const foundFile = await model.findOne(filter, {
            projection: {_sid: 1, [path]: 1}
          });
          if (!foundFile) {
            throw createError(404);
          }
          const {_sid, ...doc} = foundFile;
          const currentDocUri = get(doc, path);
          const activatedFile = await File.activate({uri}, {id: _sid});
          const {uri: nextUri, createdAt} = activatedFile;
          const nextDocUri = `${nextUri}?t=${createdAt.getTime()}`;
          // Do not loop endlessly processing updates
          if (nextDocUri === currentDocUri) {
            return;
          }
          // Update local uri ref accordingly (@TODO use populated _ids?)
          await model.updateOne(filter, {$set: {[path]: nextDocUri}});
          set(result.value, path, nextDocUri);
        }
        return soFar;
      }, Promise.resolve());
    }
  );
}
