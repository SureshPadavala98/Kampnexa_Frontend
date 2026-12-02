import { api } from "@/lib/apiClient";
import type { NotificationItem } from "@/data/types";
import {
  type BackendNotificationListResponse,
  backendNotificationToFrontend,
} from "@/types/communication";
import { getState, setState } from "./store";

/** Fetch the user's notifications and update the shared unread badge. */
export async function getNotifications(): Promise<NotificationItem[]> {
  const res = await api.get<BackendNotificationListResponse>("/notifications/");
  const mapped = res.results.map(backendNotificationToFrontend);
  setState({ notifications: mapped });
  return mapped;
}

/** Mark one notification read (optimistic; rolls back if the request fails). */
export async function markNotificationAsRead(id: string): Promise<void> {
  const before = getState().notifications;
  setState({ notifications: before.map((n) => (n.id === id ? { ...n, read: true } : n)) });
  try {
    await api.patch(`/notifications/${id}/read/`);
  } catch (err) {
    setState({ notifications: before });
    throw err;
  }
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const before = getState().notifications;
  setState({ notifications: before.map((n) => ({ ...n, read: true })) });
  try {
    await api.post("/notifications/mark-all-read/");
  } catch (err) {
    setState({ notifications: before });
    throw err;
  }
}

export async function deleteNotification(id: string): Promise<void> {
  const before = getState().notifications;
  setState({ notifications: before.filter((n) => n.id !== id) });
  try {
    await api.delete(`/notifications/${id}/`);
  } catch (err) {
    setState({ notifications: before });
    throw err;
  }
}
