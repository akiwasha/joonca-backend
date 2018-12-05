export const user = {
  username: '+33612345678',
  password: 'MyPassw0rd!',
  verificationAttempts: 0, // @todo defaults
  role: 'worker'
};

export const worker = {
  email: 'olouvignes@gmail.com',
  phoneNumber: '+33612345678',
  firstName: 'Olivier',
  lastName: 'Louvignes',
  nationality: 'FRA',
  gender: 'male'
};

export const file = {
  fileName: 'picture.jpg',
  key: 'workers/:_sid/picture.jpg',
  level: 'protected',
  mimeType: 'image/jpeg',
  originalFileName: 'portrait.jpg',
  size: 21590,
  status: 'pending'
};
