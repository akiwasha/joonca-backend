import type {ForeignRef, Document} from '../utils';
import type {Worker, Client, Device, Group} from './';

export type UserRole = 'admin' | 'worker' | 'user' | 'client';

export type User = Document & {
  avatar?: string;
  client?: ForeignRef<Client>;
  devices?: ForeignRef<Device>[];
  groups?: ForeignRef<Group>[];
  email?: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: UserRole;
  username: string;
  isVerified?: boolean;
  verificationCode?: string;
  verificationCodeDate?: Date;
  verificationAttemptDate?: Date;
  verificationAttempts?: number;
  worker?: ForeignRef<Worker>;
  isEmailVerified?: boolean;
  emailVerifiedAt?: Date;
};
