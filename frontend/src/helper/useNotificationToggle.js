import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { useNotifications } from "../Context/NotificationContext";
import { requestNotificationPermission } from "./browserNotification";

export default function useNotificationToggle() {
  const { t } = useTranslation();
  const { enabled, isLoaded, setNotificationsEnabled } = useNotifications();
  const [busy, setBusy] = useState(false);

  const toggle = useCallback(async () => {
    if (busy) return;
    const next = !enabled;
    setBusy(true);
    try {
      if (next) {
        // Request permission right inside the click handler or browsers block it
        const permission = await requestNotificationPermission();
        if (permission !== "granted") toast.info(t("notifications.permissionBlocked"));
      }
      await setNotificationsEnabled(next);
      toast.success(t(next ? "notifications.enabledToast" : "notifications.disabledToast"));
    } catch (error) {
      console.error("Failed to update notification preference", error);
      toast.error(t("notifications.updateFailed"));
    } finally {
      setBusy(false);
    }
  }, [busy, enabled, setNotificationsEnabled, t]);

  return { enabled, isLoaded, busy, toggle };
}
