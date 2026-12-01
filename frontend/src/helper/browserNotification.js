import { createElement } from "react";
import { toast } from "react-toastify";
import i18n from "../i18n";
import NotificationToast from "../Components/NotificationToast";

export const isBrowserNotificationSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

export const getNotificationPermission = () =>
  isBrowserNotificationSupported() ? window.Notification.permission : "unsupported";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
};

let swRegistrationPromise = null;

export const ensureServiceWorkerRegistration = () => {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .catch(() => null);
  }
  return swRegistrationPromise;
};

export const subscribeToWebPush = async (fetchPublicKey) => {
  if (
    !isBrowserNotificationSupported() ||
    getNotificationPermission() !== "granted" ||
    typeof window === "undefined" ||
    !("PushManager" in window)
  ) {
    return null;
  }

  const reg = await ensureServiceWorkerRegistration();
  if (!reg?.pushManager) return null;

  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing.toJSON();

  const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() || (await fetchPublicKey?.());
  if (!publicKey) return null;

  const subscription = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });
  return subscription.toJSON();
};

export const unsubscribeFromWebPush = async () => {
  if (typeof window === "undefined" || !("PushManager" in window)) return null;
  const reg = await ensureServiceWorkerRegistration();
  if (!reg?.pushManager) return null;

  const existing = await reg.pushManager.getSubscription();
  if (!existing) return null;

  const endpoint = existing.endpoint;
  await existing.unsubscribe().catch(() => {});
  return endpoint;
};

// Must run inside a click handler or browsers silently ignore the permission prompt
export const requestNotificationPermission = async () => {
  if (!isBrowserNotificationSupported()) return "unsupported";
  ensureServiceWorkerRegistration();
  if (window.Notification.permission !== "default") return window.Notification.permission;
  try {
    // Older Safari uses a callback and returns undefined
    const result = await window.Notification.requestPermission();
    return result || window.Notification.permission;
  } catch {
    return window.Notification.permission;
  }
};

const openNotificationsPage = () => {
  window.focus();
  if (window.location.pathname !== "/notifications") {
    window.location.assign("/notifications");
  }
};

export const showNotificationPopup = async (notification) => {
  const title = i18n.t("notifications.postedAbout", {
    name: notification.authorName,
    keyword: notification.keyword,
  });
  const body = notification.content || "";
  const tag = `twiller-${notification.tweet}`;

  if (getNotificationPermission() === "granted") {
    const showViaServiceWorker = async () => {
      const reg = await ensureServiceWorkerRegistration();
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, { body, tag, icon: "/favicon.svg" });
        return true;
      }
      return false;
    };

    // Service Worker notifications deliver more reliably than window.Notification in hidden tabs
    if (typeof document !== "undefined" && document.hidden) {
      try {
        if (await showViaServiceWorker()) return;
      } catch {
      }
    }

    try {
      const popup = new window.Notification(title, { body, tag });
      popup.onclick = () => {
        popup.close();
        openNotificationsPage();
      };
      return;
    } catch {
      // Mobile Chrome blocks new Notification() and requires a service worker
      try {
        if (await showViaServiceWorker()) return;
      } catch (swError) {
        console.error("Service worker notification failed, using toast instead", swError);
      }
    }
  }

  try {
    toast(createElement(NotificationToast, { title, body }), {
      icon: false,
      className: "twiller-notification-toast",
      onClick: openNotificationsPage,
      autoClose: 6000,
    });
  } catch (error) {
    console.error("Notification toast failed", error);
  }
};
