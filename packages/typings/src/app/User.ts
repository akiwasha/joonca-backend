import type {ForeignRef, Document} from 'src/utils';
import type {Worker, Client, Device, Group} from 'src/app';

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
  verificationAttemptDate?: Date;
  verificationAttempts?: number;
  worker?: ForeignRef<Worker>;
};
