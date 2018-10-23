// @docs https://github.com/expressjs/multer
// @docs https://github.com/broofa/node-mime

import path from 'path';
import mkdirp from 'mkdirp';
// import mime from 'mime/lite';
// import createError from 'http-errors';
import {promisify} from 'util';
import {omit} from 'lodash';

import {unlink, rename} from 'fs';

import {STORAGE_ROOT_PATH} from './../../config/env';

// @types
import {Model} from '@mgcrea/mongodb-leaf';

const unlinkAsync = promisify(unlink);
const renameAsync = promisify(rename);
const mkdirpAsync = promisify(mkdirp);

const safelyMove = async (orig: string, dest: string) => {
  const destDirname = path.dirname(dest);
  try {
    await mkdirpAsync(destDirname);
  } catch (err) {
  } finally {
    await renameAsync(orig, dest);
  }
};

export default function fileUploadBehavior(model: Model) {
  const File = model;
  model.addStatics({
    uploadSingle: async (file: MulterFile, options: UploadOptions) => {
      try {
        const {originalname: originalFileName, mimetype: mimeType, path: originalPath, size} = file;
        const {key = originalFileName, level = 'private', owner} = options; // {key, level, owner} in aws
        // @NOTE cleanup ext?
        // mime.getExtension('application/json');
        const fileName = path.basename(key);
        const uri = `${level}/${owner}/${key}`;
        const fileInput = {
          fileName,
          originalFileName,
          mimeType,
          size,
          path: originalPath,
          originalPath,
          uri,
          level,
          owner,
          key
        };
        const insertOneResponse = await File.insertOne(fileInput);
        const {result, ops, insertedCount, insertedId} = insertOneResponse;
        const insertedFile = ops[0];
        // @TODO postInsert
        const targetPath = `${STORAGE_ROOT_PATH}/files/${uri}`;
        await safelyMove(insertedFile.path, targetPath);
        // Return response
        return omit(insertedFile, ['originalFileName', 'path', 'originalPath']);
      } catch (err) {
        await unlinkAsync(file.path).catch(err => {
          console.warn(`Failed to unlink missing file at path="${file.path}"`);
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
