import express from 'express';
import { verifyFirebaseToken } from '../middlewares/firebaseAuth.middleware.js';
import { notificationReadLimiter, notificationWriteLimiter } from '../middlewares/rateLimiters/notificationRateLimiters.js';
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  updateNotificationPreference,
  getVapidKey,
  subscribePush,
  unsubscribePush,
} from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', verifyFirebaseToken, notificationReadLimiter, getNotifications);
router.get('/unread-count', verifyFirebaseToken, notificationReadLimiter, getUnreadCount);
router.get('/vapid-public-key', notificationReadLimiter, getVapidKey);
router.patch('/read-all', verifyFirebaseToken, notificationWriteLimiter, markAllNotificationsRead);
router.patch('/preference', verifyFirebaseToken, notificationWriteLimiter, updateNotificationPreference);
router.post('/push-subscribe', verifyFirebaseToken, notificationWriteLimiter, subscribePush);
router.post('/push-unsubscribe', verifyFirebaseToken, notificationWriteLimiter, unsubscribePush);

export default router;
