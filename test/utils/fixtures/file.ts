export const path = __dirname;

export const file_userPicture = {
  key: 'users/:_sid/picture.jpg',
  fileName: 'picture.jpg',
  mimeType: 'image/jpeg',
  originalFileName: 'portrait.jpg',
  size: 21590,
  path: `${path}/files/image.jpg`,
  originalPath: `${path}/files/image.jpg`,
  level: 'protected',
  status: 'pending'
  // uri: `private/${objectId}/foo.jpg`,
};

export const file_existingFile = {
  key: 'foo.jpg',
  fileName: 'foo.jpg',
  originalFileName: 'bar.jpg',
  mimeType: 'image/jpeg',
  size: 86240,
  path: `${path}/files/image.jpg`,
  originalPath: `${path}/files/image.jpg`,
  level: 'private',
  status: 'active'
  // uri: `private/${objectId}/foo.jpg`,
  // owner: objectId,
};

export const file = file_userPicture;
