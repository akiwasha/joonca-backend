// @docs https://github.com/sindresorhus/got

// import createError from 'http-errors';
import log, {chalkString, chalkNumber, chalkStringArray} from '@joonca/utils-logger';
import got, {HTTPError} from 'got';

import {IS_PROD, ONESIGNAL_API_KEY, ONESIGNAL_APP_ID} from 'src/config/env';

const SECONDS_PER_DAY = 864e2;

type i18nField = {
  en: string;
};

type NotificationParams = {
  to: string | Array<string>;
  headings: i18nField;
  subtitle?: i18nField;
  contents: i18nField;
  data?: {[s: string]: string};
  collapse_id?: string;
  app_url?: string;
};

interface NotificationRequestBody {
  app_id: string;
  include_player_ids: Array<string>;
  headings: i18nField;
  subtitle?: i18nField;
  contents: i18nField;
  data?: {[s: string]: string};
  ttl: number;
  delayed_option: 'immediate' | 'timezone' | 'last-active';
  collapse_id?: string;
  app_url?: string;
}

interface NotificationResponseBody {
  id: string;
  recipients: number;
  external_id: string | null;
}

export const sendNotification = async ({
  to,
  headings,
  subtitle,
  contents,
  data,
  app_url,
  ...otherOptions
}: NotificationParams) => {
  const toAsArray = Array.isArray(to) ? to : [to];
  log.info(`Sending a new notification via onesignal to=${chalkStringArray(toAsArray)}`);
  if (!IS_PROD) {
    return {ok: 1};
  }

  // @docs https://documentation.onesignal.com/reference#section-delivery
  const reqBody: NotificationRequestBody = {
    app_id: ONESIGNAL_APP_ID,
    include_player_ids: toAsArray,
    headings,
    contents,
    delayed_option: 'immediate',
    // delivery_time_of_day: '9:00AM',
    ttl: 5 * SECONDS_PER_DAY, // 5 days
    ...(app_url && {app_url}),
    ...otherOptions
  };
  if (subtitle) {
    reqBody.subtitle = subtitle;
  }
  if (data) {
    reqBody.data = data;
  }

  try {
    await got.post<NotificationResponseBody>('https://onesignal.com/api/v1/notifications', {
      responseType: 'json',
      json: reqBody,
      headers: {Authorization: `Basic ${ONESIGNAL_API_KEY}`}
    });
    return {ok: 1};
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode, statusMessage, body} = err.response;
      log.warn(
        `Failed to send notification via onesignal, HTTPError code=${chalkNumber(statusCode)}, message=${chalkString(
          statusMessage
        )}, body=${JSON.stringify(body)}`
      );
      return {ok: 0, err: {code: statusCode, message: statusCode}};
    }
    log.warn(`Failed to send notification via onesignal, with unknown error`, err);
    return {ok: 0};
  }
};

/*

- Request

```json
{
  "notification": {
    "send_after": "",
    "delayed_option": "immediate",
    "delivery_time_of_day": "4:25PM",
    "client_id": "f28b97fb-bc8d-490f-85a8-bd3779254715",
    "headings": {"en": "Test Badge! Bis! Repetita!"},
    "subtitle": {"en": ""},
    "contents": {"en": "Votre candidature a été acceptée!"},
    "spoken_text": {},
    "android_group_message": {"en": ""},
    "adm_group_message": {"en": ""},
    "data": "{\"foo\":\"bar\",\"bar\":\"baz\"}",
    "buttons": null,
    "web_buttons": null,
    "isIos": true,
    "ios_badgeType": "SetTo",
    "ios_badgeCount": 1,
    "ios_sound": "",
    "content_available": false,
    "ios_category": "",
    "mutable_content": false,
    "isAndroid": false,
    "android_channel_id": "",
    "existing_android_channel_id": "",
    "android_sound": "",
    "small_icon": "",
    "large_icon": "",
    "large_icon_type": "",
    "big_picture": "",
    "big_picture_type": "",
    "android_led_color": "",
    "android_accent_color": "",
    "android_visibility": 1,
    "android_group": "",
    "android_background_data": false,
    "isAdm": false,
    "adm_sound": "",
    "adm_small_icon": "",
    "adm_large_icon": "",
    "adm_large_icon_type": "",
    "adm_big_picture": "",
    "adm_big_picture_type": "",
    "adm_group": "",
    "amazon_background_data": false,
    "isWP": false,
    "wp_sound": "",
    "isWP_WNS": false,
    "wp_wns_sound": "",
    "isMacOSX": false,
    "mac_osx_badgeType": "None",
    "mac_osx_badgeCount": 1,
    "mac_osx_sound": "",
    "mac_osx_content_available": false,
    "isChrome": false,
    "chrome_icon": "",
    "chrome_big_picture": "",
    "isChromeWeb": false,
    "chrome_web_icon": "",
    "chrome_web_icon_type": "",
    "chrome_web_image": "",
    "chrome_web_image_type": "",
    "chrome_web_badge": "",
    "chrome_web_badge_type": "",
    "isSafari": false,
    "isFirefox": false,
    "firefox_icon": "",
    "firefox_icon_type": "",
    "isAlexa": false,
    "isEdge": false,
    "collapse_id": "",
    "priority": 5,
    "ttl": "",
    "url": "",
    "isEmail": false,
    "email_body": "",
    "email_body_json": "",
    "ios_attachments": "",
    "ios_attachments_type": "",
    "include_player_ids": ["d819a89b-5c41-43af-af1d-b6f6ab792061"]
  }
}

- Response

```json
{
  id: 'c7cdc5a9-251d-4ff3-a9a7-5600e1c7ad7d',
  recipients: 1,
  external_id: null
}
```

```
*/
