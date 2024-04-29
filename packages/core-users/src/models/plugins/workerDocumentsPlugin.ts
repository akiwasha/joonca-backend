import {File, WorkerDocument} from '@joonca/typings';
import {Model, chalkString, log} from '@mongozest/core';

export const workerDocumentsPlugin = (model: Model<WorkerDocument>): void => {
  model.post('updateOne', async (_operation, _filter, update) => {
    const fileModel = model.otherModel<File>('File');
    if (update.$pull?.documents) {
      const {documents} = update.$pull;
      await fileModel.deleteOne({path: `/files/${removeQueryString(documents.path)}`});
    }
  });
};

const removeQueryString = (path: string | {$in: string[]}): string | {$in: string[]} => {
  if (typeof path === 'string') {
    return path.split('?')[0];
  } else if (path.$in) {
    return {$in: path.$in.map((p) => p.split('?')[0])};
  }
  return path;
};
