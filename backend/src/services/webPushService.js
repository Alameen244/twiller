import * as webpush from 'web-push';
import PushSubscription from '../models/pushSubscriptionModel.js';

let configuredSignature = null;

export const getVapidPublicKey = () => process.env.VAPID_PUBLIC_KEY?.trim() || null;

const getVapidConfig = () => {
  const publicKey = getVapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || null;
  const rawSubject =
    process.env.VAPID_SUBJECT?.trim() ||
    (process.env.EMAIL_USER ? `mailto:${process.env.EMAIL_USER.trim()}` : 'mailto:notifications@twiller.app');
  const subject = rawSubject.startsWith('mailto:') || rawSubject.startsWith('https://')
    ? rawSubject
    : `mailto:${rawSubject}`;

  return { publicKey, privateKey, subject };
};

export const isWebPushConfigured = () => {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
};

const ensureVapidConfigured = () => {
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) return false;

  const signature = `${subject}|${publicKey}|${privateKey}`;
  if (configuredSignature !== signature) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configuredSignature = signature;
  }
  return true;
};

export const sendPushToUsers = async (userIds, payload) => {
  if (!userIds?.length || !ensureVapidConfigured()) return 0;

  const subscriptions = await PushSubscription.find({ user: { $in: userIds } })
    .select('_id endpoint keys')
    .lean();
  if (subscriptions.length === 0) return 0;

  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, body)
    )
  );

  const staleIds = [];
  let sentCount = 0;

  results.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      sentCount += 1;
      return;
    }
    const statusCode = res.reason?.statusCode;
    if (statusCode === 404 || statusCode === 410) {
      staleIds.push(subscriptions[idx]._id);
    } else {
      console.error('Web push delivery failed:', res.reason?.message || res.reason);
    }
  });

  if (staleIds.length > 0) {
    await PushSubscription.deleteMany({ _id: { $in: staleIds } }).catch(() => {});
  }

  return sentCount;
};
