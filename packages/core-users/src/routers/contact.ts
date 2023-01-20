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
    console.log(body);
    //#TODO implement rate-limiting, check out https://blog.logrocket.com/rate-limiting-node-js/

    //@TODO send email to hey@joonca.com
    const {email, name, subject, message} = body;
    sendEmail({
      from: {email: 'hey@joonca.com', name: 'Formulaire Contact'},
      subject,
      text: message,
      to: [{email: 'pierre-laurent@joonca.com', name: 'Pierre-Laurent'}],
      replyTo: email
    });
    res.json({ok: 1});
  })
);
