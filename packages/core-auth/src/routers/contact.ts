import {sendEmail} from '@joonca/utils-comms';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';

const router = createRouter();

export default router;

// Contact API
router.post(
  '/contact',
  asyncHandler(async (req, res) => {
    const {body} = req;
    const {email, subject, message} = body;
    sendEmail({
      from: {email: 'hey@joonca.com', name: 'Formulaire Contact'},
      subject,
      text: message,
      to: [{email: 'hey@joonca.com', name: 'Contact Joonca'}],
      replyTo: email
    });
    res.json({ok: 1});
  })
);
