import type {File, MulterFile} from '@joonca/typings';
import {Model, ModelInput} from '@mongozest/core';
import {assert} from 'console';
import createError from 'http-errors';
import {omit} from 'lodash';
import mime from 'mime-types';
import {FilterQuery} from 'mongodb';
import {basename} from 'path';
import {STORAGE_ROOT_PATH} from 'src/config/env';
import {safelyMove, unlinkAsync} from 'src/utils/file';
import log, {chalkString} from 'src/utils/logger';

export const fileUploadBehavior = (fileModel: Model<File>): void => {
  //
  type GetUriProps = Pick<File, 'key' | 'level' | 'owner' | 'status'> & {
    ext: string | false;
  };
  const getUri = ({key, level, owner, status, ext}: GetUriProps) => {
    assert(level === 'public' || owner, 'Missing owner while performing getUri()');
    const isPending = status === 'pending';
    // Override any existing extension
    const keyWithExt = ext ? `${key.split('.')[0]}.${ext}` : key;
    const uri = [level, level !== 'public' ? owner : null, isPending ? '.tmp' : null, keyWithExt]
      .filter(Boolean)
      .join('/');
    return uri;
  };

  const getPath = ({uri}: Pick<File, 'uri'>) => `/files/${uri}`;

  fileModel.addStatics({
    getUri,
    getPath,
    activate: async (query: FilterQuery<File>, params: {id: string}) => {
      log.info(`Activating files with query=${chalkString(JSON.stringify(query))}`);
      const pendingFile = await fileModel.findOne(query, {
        projection: {_id: 1, _sid: 1, uri: 1, key: 1, level: 1, owner: 1, status: 1, path: 1, mimeType: 1, createdAt: 1}
      });
      if (!pendingFile) {
        throw createError(404, 'No pending file');
      }
      const {uri, mimeType, path, status, key, level, owner, createdAt} = pendingFile;
      if (status === 'active') {
        // Already active
        return {uri, path, key, createdAt};
      }
      const nextStatus = 'active';
      const nextKey = key.replace(/:_?s?id/, params.id);
      const ext = mime.extension(mimeType);
      const nextUri = getUri({key: nextKey, level, owner, status: nextStatus, ext});

      // Look for duplicates
      const existingFile = await fileModel.findOne(
        {uri: nextUri},
        {
          projection: {_id: 1}
        }
      );
      if (existingFile) {
        log.info(`Deleting duplicate file ${chalkString(JSON.stringify(existingFile))}`);
        await fileModel.deleteById(existingFile._id!);
      }

      const nextPath = getPath({uri: nextUri});
      await safelyMove(`${STORAGE_ROOT_PATH}${pendingFile.path}`, `${STORAGE_ROOT_PATH}${nextPath}`);
      await fileModel.updateOne(query, {
        $set: {key: nextKey, uri: nextUri, path: nextPath, status: nextStatus}
      });
      return {uri: nextUri, path: nextPath, key: nextKey, createdAt};
    },
    uploadSingle: async (file: MulterFile, extraProps: ModelInput<File>) => {
      if (!file) {
        throw createError(400, 'Missing file');
      }
      const {originalname: originalFileName, filename: uploadId, mimetype: mimeType, path: originalPath, size} = file;
      try {
        const {key = originalFileName, level = 'private', owner, status = 'pending', replace = true} = extraProps;
        const fileName = basename(key);
        const ext = mime.extension(mimeType);
        const finalKey = key.replace(/:_?s?id/, uploadId);
        const uri = getUri({key: finalKey, level, owner, status, ext});
        const nextPath = getPath({uri}); // relative to STORAGE_ROOT_PATH
        log.info(`About to insert new file with uri=${chalkString(uri)} from path=${chalkString(originalPath)}`);
        const fileInput: File = {
          fileName,
          originalFileName,
          mimeType,
          size,
          path: nextPath,
          originalPath,
          uri,
          status,
          level,
          owner,
          createdBy: owner,
          originalKey: key,
          key
        };
        const existingFile = await fileModel.findOne({uri}, {projection: {_id: 1, _sid: 1}});
        const insertOneResponse =
          replace && existingFile
            ? await fileModel.replaceOne(
                {uri},
                {...fileInput, _id: existingFile._id, _sid: existingFile._sid},
                {upsert: true}
              )
            : await fileModel.insertOne(fileInput);
        const {ops} = insertOneResponse;
        const insertedFile = ops[0];
        // @TODO postInsert
        await safelyMove(originalPath, `${STORAGE_ROOT_PATH}${nextPath}`);
        // Return response
        return omit(insertedFile, ['path', 'originalPath']);
      } catch (err) {
        log.warn(`Error while processing file="${originalFileName}" at path=${originalPath}`);
        await unlinkAsync(file.path).catch(() => {
          log.warn(`Failed to unlink missing file at path="${file.path}"`);
        });
        throw err;
      }
    }
  });
};
