import assert from 'assert';
import client from './client';

export const fetchApiAccount = async () => {
  const {body} = await client.get('/apiaccount');
  return body;
};

export const fetchNotifications = async () => {
  const {body} = await client.get('/notification');
  // Checks
  assert(body && body.notifications && body.notifications.list);
  const {list} = body.notifications;
  assert(Array.isArray(list));
  return list;
};

export const acknowledgeNotifications = async (list = []) => {
  assert(Array.isArray(list) && list.length > 0);
  const reqBody = {notifications: {list: list.map(id => ({id}))}};
  const {body} = await client.post('/notification/acknowledge', {body: reqBody, json: true});
  // body === 'n'
  return {ok: 1};
};

export const getOrder = async (id: string) => {
  const {body} = await client.get(`/order/${id}`);
  // Checks
  assert(body && body.order);
  return body.order;
};
