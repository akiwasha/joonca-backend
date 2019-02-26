export const sendNotification = async () => {
  return {ok: 1};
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
