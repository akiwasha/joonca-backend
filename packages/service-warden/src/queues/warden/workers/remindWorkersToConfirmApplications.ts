import {createReminder, fetchReminders, fetchUnconfirmedApplicationsToRemind, updateReminder} from 'src/api/joonca';
import {notificationsQueue} from '@joonca/bridge-notifications';
import log from 'src/utils/logger';

export const remindWorkersToConfirmApplications = async () => {
  const unconfirmedApplications = await fetchUnconfirmedApplicationsToRemind();
  log.info(`There are ${unconfirmedApplications.length} unconfirmed applications to remind.`);
  if (unconfirmedApplications.length) {
    log.info(
      `Warden detected that ${unconfirmedApplications.length} unconfirmed applications can be reminded to confirm.`
    );
    for (const application of unconfirmedApplications) {
      log.info(`Unconfirmed application ${application._sid} can be reminded to confirm.`);
      await notificationsQueue.add(
        'notifyWorkerAboutUnconfirmedApplication',
        {applicationSid: application._sid},
        {lifo: true}
      );
      const existingReminders = await fetchReminders({filter: {application: application._id}});
      if (!existingReminders.length) {
        log.info(`No reminders for application ${application._sid} found. Creating one.`);
        await createReminder({
          application: application._id,
          type: 'confirmApplication',
          sentCount: 1,
          lastSentAt: new Date()
        });
      }
      if (existingReminders.length === 1) {
        log.info(`Reminder for application ${application._sid} found. Updating it.`);
        const reminder = existingReminders[0];
        await updateReminder(reminder._sid, {
          $inc: {sentCount: 1},
          $set: {
            lastSentAt: new Date()
          }
        });
      }
      if (existingReminders.length > 1) {
        log.warn(`Multiple reminders for application ${application._sid} found. This should not happen. Aborting...`);
      }
    }
    log.info(`Reminders related to ${unconfirmedApplications.length} unconfirmed applications have been sent.`);
  } else {
    log.info('No unconfirmed applications to remind.');
  }
};
