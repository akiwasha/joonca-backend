import * as fs from 'fs';
import got from 'got';

export const downloadFile = async (downloadUrl: string, options = {targetFolder: './', fileName: 'temp'}) => {
  if (!downloadUrl) {
    return;
  }
  try {
    const response = await got.get(downloadUrl, {
      responseType: 'buffer'
    });

    const path = options.targetFolder + options.fileName;
    fs.writeFileSync(path, response.body);

    console.log(`Fichier téléchargé et sauvegardé sous : ${options.fileName}`);
  } catch (error) {
    console.error('Erreur lors du téléchargement du fichier:', error);
  }
};

export const readJSON = (filePath: string) => {
  let rawdata = fs.readFileSync(filePath);
  return JSON.parse(rawdata.toString());
};

export const writeJSON = (data: any, filePath: string) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};
