export const path = __dirname;

export const file = {
  fileName: 'picture.jpg',
  key: 'workers/:_sid/picture.jpg',
  level: 'protected',
  mimeType: 'image/jpeg',
  originalFileName: 'portrait.jpg',
  size: 21590,
  status: 'pending'
};

export const file_existingFile = {
  fileName: 'foo.jpg',
  originalFileName: 'bar.jpg',
  mimeType: 'image/jpeg',
  size: 86240,
  path: `${path}/files/image.jpg`,
  originalPath: `${path}/files/image.jpg`,
  level: 'private',
  status: 'active',
  // uri: `private/${objectId}/foo.jpg`,
  // owner: objectId,
  key: 'foo.jpg'
};
