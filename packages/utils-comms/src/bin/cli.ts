#!/usr/bin/env ts-node

import {eta, defaults, TMP_PATH, TEMPLATES_PATH} from '../config/eta';
import path, {resolve} from 'path';
import {readdir, writeFile} from 'fs/promises';
import {PathLike} from 'fs';
import {stripEmojis} from '../utils';

const listFiles = async (directory: PathLike): Promise<string[]> => {
  const list = await readdir(directory, {withFileTypes: true});
  const files = list.filter((item) => item.isFile()).map((item) => item.name);
  return files;
};

const fixtures = {
  ...defaults,
  email: 'pierre-laurent@joonca.com',
  subject: stripEmojis(`🎉 IVALIS vous invite à rejoindre Joonca!`),
  organizationName: 'IVALIS'
};

const renderFile = async (name: string) => {
  const contents = await eta.renderFile(name, fixtures);
  if (!contents) {
    return;
  }
  await writeFile(path.resolve(TMP_PATH, name.replace(/\.eta$/, '.mjml')), contents);
};

const PATHS = [resolve(TEMPLATES_PATH, 'worker')];

(async () => {
  const files = await PATHS.reduce<Promise<string[]>>(async (promiseSoFar, path) => {
    const soFar = await promiseSoFar;
    return soFar.concat(await listFiles(path));
  }, Promise.resolve([]));
  for (const file of files) {
    await renderFile(file);
  }
})();
