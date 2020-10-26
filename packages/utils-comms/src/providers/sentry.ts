import * as Sentry from '@sentry/node';
import {Severity} from '@sentry/node';
import {IS_PROD} from 'src/config/env';

export const captureMessage = (message: string, level?: Severity) => {
  try {
    const eventId = IS_PROD ? Sentry.captureMessage(message, level) : null;
    return {ok: 1, eventId};
  } catch (err) {
    return {ok: 0, eventId: null};
  }
};
