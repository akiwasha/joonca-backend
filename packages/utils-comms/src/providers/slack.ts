// @see https://www.webfx.com/tools/emoji-cheat-sheet/
import {IncomingWebhook, IncomingWebhookSendArguments, IncomingWebhookResult} from '@slack/webhook';
import {SLACK_WEBHOOK_URL} from 'src/config/env';

// Initialize
const webhook = new IncomingWebhook(SLACK_WEBHOOK_URL);

export const sendMessage = async (
  message: string | IncomingWebhookSendArguments
): Promise<null | IncomingWebhookResult> => {
  try {
    const result = await webhook.send(message);
    return result;
  } catch (err) {
    return null;
  }
};

export const notifyAboutCreatedUser = async (user) => {
  const {username, createdAt, role} = user;
  return sendMessage({
    icon_emoji: ':tada:',
    text: `A new ${role} user has been created! :tada:`,
    attachments: [
      {
        color: 'good',
        fields: [
          {title: 'role', value: role, short: true},
          {title: 'username', value: username, short: true},
          {title: 'createdAt', value: createdAt, short: true}
        ]
      }
    ]
  });
};

export const notifyAboutCreatedWorker = async (worker) => {
  const {_sid: workerSid, user, createdAt} = worker;
  const {gender = '?', nationality = '?', birthdate = '?'} = worker;
  // @see https://www.webfx.com/tools/emoji-cheat-sheet/
  return sendMessage({
    icon_emoji: ':tada:',

    text: `A new worker has been created! :tada:`,
    attachments: [
      {
        title: 'Joonca',
        title_link: 'https://admin.joonca.com/',
        color: 'good',
        fields: [
          {title: '_sid', value: workerSid, short: true},
          {title: 'user', value: user, short: true},
          {title: 'gender', value: gender, short: true},
          {title: 'nationality', value: nationality, short: true},
          {title: 'createdAt', value: createdAt, short: true}
        ],
        fallback: 'Book your flights at https://flights.example.com/book/r123456',
        actions: [
          {
            type: 'button',
            text: '🔗 View Worker',
            url: `https://admin.joonca.com/workers/${workerSid}/view`
          }
        ]
      }
    ]
  });
};
