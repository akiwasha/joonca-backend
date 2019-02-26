export const sendSms = async () => {
  return {ok: 1};
};

/*
{
  ID: 'f92779ad-7448-4174-8330-87c64852d86e',
  From: 'Joonca',
  To: '+33605226225',
  Status: {
    Code: 1,
    Name: 'sent_pending',
    Description: 'Message is being sent'
  },
  Cost: {
    Value: 0.04,
    Currency: 'EUR'
  },
  CreationTS: 1551120249,
  Text: 'Votre code est 8888',
  SmsCount: 1
}
*/

export const sendEmail = async () => {
  return {ok: 1};
};

/*
{
  "Messages": [
    {
    "Status": "success",
    "To": [
        {
        "Email": "passenger1@mailjet.com",
        "MessageUUID": "123",
        "MessageID": 456,
        "MessageHref": "https://api.mailjet.com/v3/message/456"
        },
        {
        "Email": "passenger2@mailjet.com",
        "MessageUUID": "124",
        "MessageID": 457,
        "MessageHref": "https://api.mailjet.com/v3/message/457"
        }
      ],
    "Cc": [
        {
        "Email": "copilot@mailjet.com",
        "MessageUUID": "125",
        "MessageID": 458,
        "MessageHref": "https://api.mailjet.com/v3/message/458"
        }
      ],
    "Bcc": [
        {
        "Email": "air-traffic-control@mailjet.com",
        "MessageUUID": "126",
        "MessageID": 459,
        "MessageHref": "https://api.mailjet.com/v3/message/459"
        }
      ]
    }
  ]
}
*/
