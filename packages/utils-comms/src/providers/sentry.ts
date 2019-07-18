import * as Sentry from '@sentry/node';
import {Severity} from '@sentry/node';

export const captureMessage = (message: string, level?: Severity) => {
  try {
    const eventId = Sentry.captureMessage(message, level);
    return {ok: 1, eventId};
  } catch (err) {
    return {ok: 0, eventId: null};
  }
};
