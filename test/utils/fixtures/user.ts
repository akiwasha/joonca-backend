import {ObjectId} from 'bson';

export const user_olouvignes = {
  username: 'olouvignes@gmail.com',
  password: 'MyPassw0rd!',
  firstName: 'Olivier',
  lastName: 'Louvignes',
  email: 'olouvignes@gmail.com',
  phoneNumber: '+33612345671',
  role: 'worker'
};

export const user_fmarchal = {
  username: 'frederic.marchal@ivalisgroup.com',
  password: 'MyPassw0rd!',
  firstName: 'Frédéric',
  lastName: 'Marchal',
  email: 'frederic.marchal@ivalisgroup.com',
  phoneNumber: '+33612345672',
  role: 'admin',
  isVerified: true
};

export const user_admin = {
  username: 'olivier@mg-crea.com',
  firstName: 'Olivier',
  lastName: 'Louvignes',
  email: 'olivier@mg-crea.com',
  phoneNumber: '+33612345673',
  password: 'MyPassw0rd!',
  role: 'admin'
};

export const user_worker = {
  username: 'olouvignes@gmail.com',
  password: 'MyPassw0rd!',
  firstName: 'Olivier',
  lastName: 'Louvignes',
  email: 'olouvignes@gmail.com',
  phoneNumber: '+33612345674',
  role: 'worker'
};

export const user_client = {
  username: 'catherine.mocquery@ivalisgroup.com',
  password: 'MyPassw0rd!',
  firstName: 'Catherine',
  lastName: 'Mocquery',
  email: 'catherine.mocquery@ivalisgroup.com',
  phoneNumber: '+33612345675',
  role: 'client'
};

export const workerBeforeOnboarding = {
  _id: '5d2516c30e0a083c7657f68c',
  _sid: 'EigmuGf9X',
  username: '+33612345676',
  phoneNumber: '+33612345676',
  role: 'worker',
  groups: ['5c41cbaaddbc28171a289f38'],
  isVerified: true,
  createdAt: '2019-07-09T22:35:47.848Z',
  updatedAt: '2019-07-09T22:35:51.205Z',
  isBlocked: false,
  verificationAttempts: 1,
  devices: ['5d13275ede19a3d81550dc91'],
  verificationCodeDate: '2019-07-09T22:35:47.861Z',
  verificationAttemptDate: '2019-07-09T22:35:51.191Z',
  verifiedAt: '2019-07-09T22:35:51.204Z'
};

export const user_mongozest = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@gmail.com',
  device: new ObjectId('1a1a836f1cf9087b520148de')
};

export const user = user_admin;
