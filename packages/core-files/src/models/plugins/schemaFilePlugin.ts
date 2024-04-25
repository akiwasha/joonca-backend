import type {File, WorkerDocument} from '@joonca/typings';
import {DefaultSchema, Model, WriteableUpdateQuery} from '@mongozest/core';
import createError from 'http-errors';
import {get, has, isString, isUndefined, set} from 'lodash';

export const schemaFilePlugin = <TSchema extends DefaultSchema>(model: Model<TSchema>): void => {
  const fileModel = model.otherModel<File>('File');

  const propsWithFile: Map<string, boolean> = new Map();
  model.post('initialize:property', (prop, path: string) => {
    if (isString(prop) || isUndefined(prop.file)) {
      return;
    }
    propsWithFile.set(path, prop.file);
  });

  // Handle document insertion
  model.post('insert', async (operation, insert) => {
    if (!propsWithFile.size) {
      return;
    }
    const {ops} = operation.get('result');
    const inserted = ops[0];
    const {_id, _sid} = inserted;
    const propsWithFileArray = Array.from(propsWithFile.entries());
    await propsWithFileArray.reduce(async (promiseSoFar, entry) => {
      const soFar = await promiseSoFar;
      const [path, _options] = entry;
      if (has(insert, path)) {
        const uri = (get(insert, path as keyof TSchema) as string).split('?')[0];
        // Activate pending file
        // @TODO http request to storage service!
        // @ts-expect-error requires proper model extension
        const {uri: nextUri, createdAt} = await fileModel.activate({uri}, {id: _sid});
        // Update local uri ref accordingly (@TODO use populated _ids?)
        const docUri = `${nextUri}?t=${createdAt.getTime()}`;
        await fileModel.updateOne({_id}, {$set: {[path]: docUri}});
        set(inserted, path, docUri);
      }
      return soFar;
    }, Promise.resolve());
  });

  model.post('update', async (operation, filter, update) => {
    if (!propsWithFile.size) {
      return;
    }
    const result = operation.get('result');
    const method = operation.get('method');
    const propsWithFileArray = Array.from(propsWithFile.entries());
    await propsWithFileArray.reduce(async (promiseSoFar, entry) => {
      const soFar = await promiseSoFar;
      const [path, _options] = entry;
      const isUpdatingExpenseItemDocument = has(update.$set?.['expenseItems.$'], 'attachedFile');
      if (has(update.$set, path) || isUpdatingExpenseItemDocument) {
        const uri = isUpdatingExpenseItemDocument
          ? (get(update.$set?.['expenseItems.$'], 'attachedFile' as keyof TSchema) as string).split('?')[0]
          : (get(update.$set, path as keyof TSchema) as string).split('?')[0];
        // Activate pending file
        const foundFile = await model.findOne(filter, {
          projection: {_sid: 1, [path]: 1}
        });
        if (!foundFile) {
          throw createError(404);
        }
        const {_sid, ...doc} = foundFile;
        const currentDocUri = get(doc, path);
        // @ts-expect-error requires proper model extension
        const activatedFile = await fileModel.activate({uri}, {id: _sid});
        const {uri: nextUri, createdAt} = activatedFile;
        const nextDocUri = `${nextUri}?t=${createdAt.getTime()}`;
        // Do not loop endlessly processing updates
        if (nextDocUri === currentDocUri) {
          return;
        }
        // Update local uri ref accordingly (@TODO use populated _ids?)
        const newUpdate = isUpdatingExpenseItemDocument
          ? {$set: {['expenseItems.$.attachedFile']: nextDocUri}}
          : {$set: {[path]: nextDocUri}};
        await model.updateOne(filter, newUpdate as unknown as WriteableUpdateQuery<TSchema>);
        if (method === 'findOneAndUpdate') {
          // @ts-expect-error requires fixed FindAndModifyWriteOpResultObject
          set(result.value, path, nextDocUri);
        }
      }
      return soFar;
    }, Promise.resolve());
    const isAddingDocument = has(update.$push, 'documents');
    if (isAddingDocument) {
      const uri = (get(update.$push?.documents, 'path' as keyof TSchema) as string).split('?')[0];
      // Activate pending file
      const foundFile = await model.findOne(filter);
      if (!foundFile) {
        throw createError(404);
      }
      const {_sid, ...doc} = foundFile;
      const currentDocUris = (get(doc, 'documents', []) as Array<{path: string}>).map(({path}) => path);
      // @ts-expect-error requires proper model extension
      const activatedFile = await fileModel.activate({uri}, {id: _sid});
      const {uri: nextUri, createdAt} = activatedFile;
      const nextDocUri = `${nextUri}?t=${createdAt.getTime()}`;
      // Do not loop endlessly processing updates
      if (currentDocUris.includes(nextDocUri)) {
        return;
      }
      // Update local uri ref accordingly (@TODO use populated _ids?)
      const newUpdate = {
        $push: {
          documents: {
            path: nextDocUri,
            name: get(update.$push?.documents, 'name'),
            type: get(update.$push?.documents, 'type')
          }
        }
      };
      await model.updateOne(filter, newUpdate as unknown as WriteableUpdateQuery<TSchema>);
      if (method === 'findOneAndUpdate') {
        // @ts-expect-error requires fixed FindAndModifyWriteOpResultObject
        let documents = get(result.value, 'documents', []);
        // hacky way to remove duplicates (keep only the activated file and remove the.tmp file)
        if (documents.length > 0) {
          const documentsToDelete = documents.filter((doc: WorkerDocument) => doc.path.includes('.tmp'));
          const deletionUpdate = {
            $pull: {documents: {path: {$in: documentsToDelete.map(({path}: {path: string}) => path)}}}
          };
          await model.updateOne(filter, deletionUpdate as unknown as WriteableUpdateQuery<TSchema>);
        }
      }
    }
  });
};
