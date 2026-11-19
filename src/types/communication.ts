import type { NotificationItem, Conversation, NotificationType } from "@/data/types";

export interface BackendNotification {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  notification_value: string;
  notification_offer_type: string;
  notification_image: string | null;
  is_read: boolean;
  created_at: string;
}

export interface BackendNotificationListResponse {
  success: boolean;
  results: BackendNotification[];
  unread_count: number;
}

export interface BackendConversationParticipant {
  user_id: string;
  username: string;
  name: string;
  role: string;
}

export interface BackendMessageItem {
  id: string;
  sender_id: string;
  sender_username?: string;
  sender_name?: string;
  message_type: string;
  message: string;
  is_edited?: boolean;
  created_at: string;
}

export interface BackendConversation {
  id: string;
  conversation_type: string;
  context_type: string;
  title: string;
  with_user: BackendConversationParticipant;
  last_message: BackendMessageItem | null;
  created_at: string;
  updated_at: string;
  participants: BackendConversationParticipant[];
}

export interface CreateConversationPayload {
  recipient_id: string;
  context_type?: "marketplace" | "job" | "internship" | "application" | "general";
  title?: string;
  message?: string;
}

/** Convert a backend notification to the frontend NotificationItem interface */
export function backendNotificationToFrontend(b: BackendNotification): NotificationItem {
  let mappedType: NotificationType = "recommendation";
  const t = (b.notification_type || "").toLowerCase();
  const o = (b.notification_offer_type || "").toLowerCase();

  if (t === "college" || t.includes("verif")) {
    mappedType = "verification";
  } else if (t === "job" || t === "internship" || o === "job" || o === "internship") {
    mappedType = "application";
  } else if (t.includes("market") || b.message.toLowerCase().includes("marketplace")) {
    mappedType = "listing";
  }

  return {
    id: b.id,
    type: mappedType,
    title: b.title,
    body: b.message || "",
    createdAt: b.created_at ? b.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
    read: Boolean(b.is_read),
  };
}

/** Convert a backend conversation to the frontend Conversation interface */
export function backendConversationToFrontend(
  b: BackendConversation,
  messages: BackendMessageItem[] = [],
  currentUserId?: string,
): Conversation {
  return {
    id: b.id,
    withName: b.with_user?.name || b.with_user?.username || "Campus Member",
    aboutListingId: b.context_type === "marketplace" ? b.title : undefined,
    messages: messages.map((m) => {
      const isMe = currentUserId ? m.sender_id === currentUserId : false;
      const timeStr = m.created_at ? m.created_at.slice(11, 16) : "";
      return {
        from: isMe ? "me" : "them",
        text: m.message,
        at: timeStr,
      };
    }),
  };
}
