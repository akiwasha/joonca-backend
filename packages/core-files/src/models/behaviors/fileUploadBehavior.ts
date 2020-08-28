// @docs https://github.com/expressjs/multer
// @docs https://github.com/broofa/node-mime

import {basename, extname} from 'path';
import createError from 'http-errors';
import {omit} from 'lodash';
import log, {chalkString} from 'src/utils/logger';
import {safelyMove, unlinkAsync} from 'src/utils/file';
import {STORAGE_ROOT_PATH} from 'src/config/env';
import {Model} from '@mongozest/core';
import {FilterQuery} from 'mongodb';
import mime from 'mime';

export default function fileUploadBehavior(model: Model): void {
  const File = model;
  model.addStatics({
    getUri: ({key, level, owner, status, ext}) => {
      const isPending = status === 'pending';
      const uri = [level, level !== 'public' ? owner : null, isPending ? '.tmp' : null, ext ? `${key}.${ext}` : key]
        .filter(Boolean)
        .join('/');
      return uri;
    },
    getPath: ({uri}) => `/files/${uri}`,
    activate: async (query: FilterQuery<any>, params: Record<string, string>) => {
      log.info(`Activating files with query=${chalkString(JSON.stringify(query))}`);
      const pendingFile = await File.findOne(query, {
        projection: {_id: 1, _sid: 1, uri: 1, key: 1, level: 1, owner: 1, status: 1, path: 1, mimeType: 1, createdAt: 1}
      });
      if (!pendingFile) {
        throw createError(404);
      }
      const {uri, mimeType, path, status, key, level, owner, createdAt} = pendingFile;
      if (status === 'active') {
        // Already active
        return {uri, path, key, createdAt};
      }
      const nextStatus = 'active';
      const nextKey = key.replace(/:_?s?id/, params.id);
      const ext = mime.extension(mimeType);
      const nextUri = File.getUri({key: nextKey, level, owner, status: nextStatus, ext});

      // Look for duplicates
      const existingFile = await File.findOne(
        {uri: nextUri},
        {
          projection: {_id: 1}
        }
      );
      if (existingFile) {
        await File.deleteById(existingFile._id);
      }

      const nextPath = File.getPath({uri: nextUri});
      await safelyMove(`${STORAGE_ROOT_PATH}${pendingFile.path}`, `${STORAGE_ROOT_PATH}${nextPath}`);
      const {result} = await File.updateOne(query, {
        $set: {key: nextKey, uri: nextUri, path: nextPath, status: nextStatus}
      });
      return {uri: nextUri, path: nextPath, key: nextKey, createdAt};
    },
    uploadSingle: async (file: MulterFile, options: UploadOptions) => {
      if (!file) {
        throw createError(400, 'Missing file');
      }
      const {originalname: originalFileName, filename: uploadId, mimetype: mimeType, path: originalPath, size} = file;
      try {
        const {key = originalFileName, level = 'private', owner, status = 'pending', replace = true} = options; // {key, level, owner} in aws
        const fileName = basename(key);
        const ext = mime.extension(mimeType);
        const finalKey = key.replace(/:_?s?id/, uploadId);
        const uri = File.getUri({key: finalKey, level, owner, status, ext});
        const nextPath = File.getPath({uri}); // relative to STORAGE_ROOT_PATH
        log.info(`About to insert new file with uri=${chalkString(uri)} from path=${chalkString(originalPath)}`);
        const fileInput = {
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
        const existingFile = await File.findOne({uri}, {projection: {_id: 1, _sid: 1}});
        const insertOneResponse =
          replace && existingFile
            ? await File.replaceOne(
                {uri},
                {...fileInput, _id: existingFile._id, _sid: existingFile._sid},
                {upsert: true}
              )
            : await File.insertOne(fileInput);
        const {ops} = insertOneResponse;
        const insertedFile = ops[0];
        // @TODO postInsert
        await safelyMove(originalPath, `${STORAGE_ROOT_PATH}${nextPath}`);
        // Return response
        return omit(insertedFile, ['path', 'originalPath']);
      } catch (err) {
        log.warn(`Error while processing file="${originalFileName}" at path=${originalPath}`);
        await unlinkAsync(file.path).catch((err) => {
          log.warn(`Failed to unlink missing file at path="${file.path}"`);
        });
        throw err;
      }
    }
  });
}

/*
## aws
<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Name>amplifyauthe92b0c7a18ce426e95d88727f9bf252f</Name><Prefix>private/eu-west-1:5a11bb11-34ad-4cb8-b0ba-cda4ee977d87/</Prefix><KeyCount>1</KeyCount><MaxKeys>300</MaxKeys><Delimiter>/</Delimiter><IsTruncated>false</IsTruncated><Contents><Key>private/eu-west-1:5a11bb11-34ad-4cb8-b0ba-cda4ee977d87/IMG_0003.JPG</Key><LastModified>2018-10-08T15:11:13.000Z</LastModified><ETag>&quot;109e40fc7414127d9f49afca2a0202fb-2&quot;</ETag><Size>6581432</Size><Owner><ID>39eadd0d2b6fd9f6d3d1ac7d5869cadb4f8ba33fdc7442167bf25a183412f832</ID><DisplayName>achats</DisplayName></Owner><StorageClass>STANDARD</StorageClass></Contents></ListBucketResult>

## multer
{
  fieldname: 'file',
  originalname: 'image.jpg',
  encoding: '7bit',
  mimetype: 'image/jpeg',
  destination: '/tmp/uploads/',
  filename: '9185d1a738d3af693962f5a7c2eed2c5',
  path: '/tmp/uploads/9185d1a738d3af693962f5a7c2eed2c5',
  size: 86240
}
*/
