import type {Document} from 'src/utils';

export type DeviceSystem = {
  name: string;
  version: string;
  locale: string;
  timezone: string;
};

export type DeviceApplication = {
  name: string;
  bundleId: string;
  version: string;
  buildNumber: string;
};

export type DeviceNotification = {
  hasPrompted: boolean;
  isEnabled: boolean;
  pushToken: string;
  userId: string;
};

export type Device = Document & {
  udid: string;
  name?: string;
  brand?: string;
  model?: string;
  manufacturer?: string;
  isEmulator?: boolean;
  isTablet?: boolean;
  hasNotch?: boolean;
  lastSeenAt?: Date;
  system?: DeviceSystem;
  application?: DeviceApplication;
  notifications?: DeviceNotification;
  isBlocked?: boolean;
};
