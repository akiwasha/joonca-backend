import {fetchInvoices} from 'src/api/joonca';
import {notificationsQueue} from '@joonca/bridge-notifications';
import log, {chalkJson} from 'src/utils/logger';

const MONMARTIN_ORG_ID = '61e88088287f7d14e8aae1e2';
const MONMARTIN_ORG_SID = 'K3SSxY21_';
const MONMARTIN_ACCOUNTANT_USERSID = 'GBSBy5Arv';
const MONMARTIN_ACCOUNTANT_EMAIL = 'nina@monmartin.fr';

// This will only check and notify for invoices related to the monMartin org
export const checkAndNotifySubmittedInvoices = async () => {
  const submittedInvoices = await fetchInvoices({
    projection: {_sid: 1, status: 1},
    filter: {status: 'submitted', organization: MONMARTIN_ORG_ID}
  });
  if (submittedInvoices.length) {
    log.info(
      `Warden detected that ${submittedInvoices.length} submitted invoices can be notified to monMartin accounting dept.`
    );

    await notificationsQueue.add(
      'notifyClientUserAboutSubmittedInvoices',
      {
        email: MONMARTIN_ACCOUNTANT_EMAIL,
        organizationSid: MONMARTIN_ORG_SID,
        userSid: MONMARTIN_ACCOUNTANT_USERSID,
        submittedInvoicesCount: submittedInvoices.length
      },
      {lifo: true} // or {priority: 1}
    );

    log.info(`A recap of ${submittedInvoices.length} submitted invoices has been sent to monMartin accounting dept.`);
  }
  const result = {ok: 1, n: submittedInvoices.length, _sids: submittedInvoices.map((i) => i._sid)};
  log.debug(`checkAndNotifySubmittedInvoices job ended with result=${chalkJson(result)}`);
  return result;
};
