import Notification from '../models/notificationModel.js';
import User from '../models/userModel.js';
import PushSubscription from '../models/pushSubscriptionModel.js';
import { getVapidPublicKey } from '../services/webPushService.js';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

const findUserFromToken = async (req) => {
  const email = req.firebaseUser?.email;
  if (!email) return null;
  return User.findOne({ email })
    .collation({ locale: 'en', strength: 2 })
    .select('_id notificationsEnabled');
};

export const getNotifications = async (req, res) => {
  try {
    const user = await findUserFromToken(req);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const parsed = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(parsed) ? Math.min(Math.max(parsed, 1), MAX_LIMIT) : DEFAULT_LIMIT;

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: user._id })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('tweet keyword content authorName read createdAt')
        .lean(),
      Notification.countDocuments({ user: user._id, read: false }),
    ]);

    return res.status(200).json({
      notifications,
      unreadCount,
      notificationsEnabled: user.notificationsEnabled === true,
    });
  } catch (err) {
    console.error('getNotifications failed:', err);
    return res.status(500).json({ message: 'Could not load notifications' });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const user = await findUserFromToken(req);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const unreadCount = await Notification.countDocuments({ user: user._id, read: false });
    return res.status(200).json({
      unreadCount,
      notificationsEnabled: user.notificationsEnabled === true,
    });
  } catch (err) {
    console.error('getUnreadCount failed:', err);
    return res.status(500).json({ message: 'Could not load the unread count' });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    const user = await findUserFromToken(req);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const result = await Notification.updateMany(
      { user: user._id, read: false },
      { $set: { read: true } }
    );
    return res.status(200).json({ message: 'All notifications marked as read', modifiedCount: result.modifiedCount });
  } catch (err) {
    console.error('markAllNotificationsRead failed:', err);
    return res.status(500).json({ message: 'Could not mark notifications as read' });
  }
};

export const updateNotificationPreference = async (req, res) => {
  try {
    const { enabled } = req.body || {};
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ message: '"enabled" must be true or false' });
    }

    const user = await findUserFromToken(req);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await User.updateOne({ _id: user._id }, { $set: { notificationsEnabled: enabled } });
    return res.status(200).json({ message: 'Notification preference updated', notificationsEnabled: enabled });
  } catch (err) {
    console.error('updateNotificationPreference failed:', err);
    return res.status(500).json({ message: 'Could not update the preference' });
  }
};

export const getVapidKey = (_req, res) => {
  return res.status(200).json({ publicKey: getVapidPublicKey() });
};

export const subscribePush = async (req, res) => {
  try {
    const subscription = req.body?.subscription || req.body;
    const endpoint = typeof subscription?.endpoint === 'string' ? subscription.endpoint.trim() : '';
    const p256dh = typeof subscription?.keys?.p256dh === 'string' ? subscription.keys.p256dh.trim() : '';
    const auth = typeof subscription?.keys?.auth === 'string' ? subscription.keys.auth.trim() : '';

    if (!endpoint.startsWith('https://') && !endpoint.startsWith('http://')) {
      return res.status(400).json({ message: 'Valid push subscription endpoint is required' });
    }
    if (!p256dh || !auth) {
      return res.status(400).json({ message: 'Push subscription keys are required' });
    }

    const user = await findUserFromToken(req);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { $set: { user: user._id, endpoint, keys: { p256dh, auth } } },
      { upsert: true, new: true }
    );

    return res.status(200).json({ message: 'Push subscription saved' });
  } catch (err) {
    console.error('subscribePush failed:', err);
    return res.status(500).json({ message: 'Could not save push subscription' });
  }
};

export const unsubscribePush = async (req, res) => {
  try {
    const user = await findUserFromToken(req);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
    const filter = endpoint ? { user: user._id, endpoint } : { user: user._id };
    await PushSubscription.deleteMany(filter);

    return res.status(200).json({ message: 'Push subscription removed' });
  } catch (err) {
    console.error('unsubscribePush failed:', err);
    return res.status(500).json({ message: 'Could not remove push subscription' });
  }
};
