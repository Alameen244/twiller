import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { auth } from "./firebase";
import { useAuth } from "./AuthContext";
import {
  getNotificationsApi,
  markAllNotificationsReadApi,
  updateNotificationPreferenceApi,
} from "../Apis/notificationApi";
import { showNotificationPopup } from "../helper/browserNotification";

const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 20000;
const FETCH_LIMIT = 50;
const MAX_POPUPS_PER_POLL = 5;

// Track newest popup timestamp per user in localStorage so tabs don't repeat alerts
const storageKey = (email) => `twitter-last-notified:${email}`;

const readLastNotified = (email) => {
  try {
    const raw = localStorage.getItem(storageKey(email));
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
};

const writeLastNotified = (email, ms) => {
  try {
    localStorage.setItem(storageKey(email), String(ms));
  } catch {
  }
};

const toMs = (notification) => new Date(notification.createdAt).getTime();
const newestMs = (list) => list.reduce((max, n) => Math.max(max, toMs(n)), 0);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const email = user?.email ?? null;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const activeEmailRef = useRef(null);

  const fetchNotifications = useCallback(
    async ({ popup = true, resetBaseline = false } = {}) => {
      if (!email) return null;
      const data = await getNotificationsApi(FETCH_LIMIT);
      if (activeEmailRef.current !== email) return null;

      const list = data.notifications || [];
      setNotifications(list);
      setUnreadCount(data.unreadCount || 0);
      setEnabled(data.notificationsEnabled === true);
      setIsLoaded(true);

      if (resetBaseline) {
        writeLastNotified(email, newestMs(list));
      } else if (popup && data.notificationsEnabled === true) {
        const last = readLastNotified(email);
        if (last === null) {
          writeLastNotified(email, newestMs(list));
        } else {
          const fresh = list
            .filter((n) => !n.read && toMs(n) > last)
            .sort((a, b) => toMs(a) - toMs(b));
          if (fresh.length > 0) {
            // Save watermark before showing popups so other tabs don't repeat them
            writeLastNotified(email, newestMs(fresh));
            fresh.slice(-MAX_POPUPS_PER_POLL).forEach(showNotificationPopup);
          }
        }
      }
      return data;
    },
    [email]
  );

  useEffect(() => {
    activeEmailRef.current = email;
    if (!email) {
      setNotifications([]);
      setUnreadCount(0);
      setEnabled(false);
      setIsLoaded(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      if (auth && !auth.currentUser && typeof auth.authStateReady === "function") {
        await auth.authStateReady();
      }
      if (cancelled || (auth && !auth.currentUser)) return;
      await fetchNotifications();
    })().catch((err) => console.error("Failed to load notifications", err));
    return () => {
      cancelled = true;
    };
  }, [email, fetchNotifications]);

  useEffect(() => {
    if (!email || !enabled) return undefined;
    const id = setInterval(() => {
      fetchNotifications().catch((err) => console.error("Notification polling failed", err));
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [email, enabled, fetchNotifications]);

  const setNotificationsEnabled = useCallback(
    async (value) => {
      if (!email) return;
      await updateNotificationPreferenceApi(value);
      if (value) {
        await fetchNotifications({ popup: false, resetBaseline: true });
      }
      setEnabled(value);
    },
    [email, fetchNotifications]
  );

  const markAllRead = useCallback(async () => {
    await markAllNotificationsReadApi();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  const refresh = useCallback(() => fetchNotifications(), [fetchNotifications]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      enabled,
      isLoaded,
      setNotificationsEnabled,
      markAllRead,
      refresh,
    }),
    [notifications, unreadCount, enabled, isLoaded, setNotificationsEnabled, markAllRead, refresh]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => {
  const value = useContext(NotificationContext);
  if (!value) throw new Error("useNotifications must be used within NotificationProvider");
  return value;
};
