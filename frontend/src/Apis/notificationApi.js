import { axiosInstance } from "../helper/helper";
import { endpoints } from "./EndPoints/endpoints";

export const getNotificationsApi = (limit) =>
  axiosInstance.get(endpoints.notifications, { params: { limit } }).then((r) => r.data);

export const getUnreadCountApi = () =>
  axiosInstance.get(endpoints.notificationsUnreadCount).then((r) => r.data);

export const markAllNotificationsReadApi = () =>
  axiosInstance.patch(endpoints.notificationsReadAll).then((r) => r.data);

export const updateNotificationPreferenceApi = (enabled) =>
  axiosInstance.patch(endpoints.notificationsPreference, { enabled }).then((r) => r.data);

export const getVapidPublicKeyApi = () =>
  axiosInstance.get(endpoints.notificationsVapidKey).then((r) => r.data);

export const subscribePushApi = (subscription) =>
  axiosInstance.post(endpoints.notificationsPushSubscribe, { subscription }).then((r) => r.data);

export const unsubscribePushApi = (endpoint) =>
  axiosInstance.post(endpoints.notificationsPushUnsubscribe, { endpoint }).then((r) => r.data);
