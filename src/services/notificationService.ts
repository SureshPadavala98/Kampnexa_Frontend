import { api } from "@/lib/apiClient";
import {
  type BackendNotification,
  type BackendNotificationListResponse,
  backendNotificationToFrontend,
} from "@/types/communication";
import { getState, setState } from "./store";

/** Fetch all notifications for the authenticated student from Django backend. */
export async function getNotifications(): Promise<BackendNotificationListResponse> {
  try {
    const res = await api.get<BackendNotificationListResponse>("/notifications/");
    const mapped = res.results.map(backendNotificationToFrontend);

    setState((prev) => ({
      notifications: mapped.length > 0 ? mapped : prev.notifications,
    }));

    return res;
  } catch {
    // Return local state fallback
    const local = getState().notifications;
    return {
      success: true,
      results: local.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.body,
        notification_type: n.type,
        notification_value: "",
        notification_offer_type: "",
        notification_image: null,
        is_read: n.read,
        created_at: n.createdAt,
      })),
      unread_count: local.filter((n) => !n.read).length,
    };
  }
}

/** Mark a single notification as read on the backend and sync client state. */
export async function markNotificationAsRead(id: string): Promise<void> {
  setState((prev) => ({
    notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  }));

  try {
    await api.patch<{ success: boolean; message: string }>(`/notifications/${id}/read/`);
  } catch {
    // Handled locally
  }
}

/** Mark all notifications as read on the backend and sync client state. */
export async function markAllNotificationsAsRead(): Promise<void> {
  setState((prev) => ({
    notifications: prev.notifications.map((n) => ({ ...n, read: true })),
  }));

  try {
    await api.post<{ success: boolean; message: string }>("/notifications/mark-all-read/");
  } catch {
    // Handled locally
  }
}

/** Delete / dismiss a notification on the backend and remove from client state. */
export async function deleteNotification(id: string): Promise<void> {
  setState((prev) => ({
    notifications: prev.notifications.filter((n) => n.id !== id),
  }));

  try {
    await api.delete<{ success: boolean; message: string }>(`/notifications/${id}/`);
  } catch {
    // Handled locally
  }
}
