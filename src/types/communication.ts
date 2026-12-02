import type { NotificationItem, NotificationType } from "@/data/types";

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

export type ConversationContext =
  | {
      kind: "product";
      id: string;
      title: string;
      price: string;
      status: string;
      image_url: string | null;
    }
  | {
      kind: "application";
      id: string;
      opportunity_id: string;
      title: string;
      company: string;
      status: string;
    };

export interface BackendConversation {
  id: string;
  conversation_type: string;
  context_type: string;
  title: string;
  with_user: BackendConversationParticipant | null;
  last_message: BackendMessageItem | null;
  unread_count: number;
  context: ConversationContext | null;
  created_at: string;
  updated_at: string;
  participants: BackendConversationParticipant[];
}

/** Convert a backend notification to the frontend NotificationItem interface. */
export function backendNotificationToFrontend(b: BackendNotification): NotificationItem {
  let mappedType: NotificationType = "recommendation";
  const t = (b.notification_type || "").toLowerCase();
  const o = (b.notification_offer_type || "").toLowerCase();
  const value = b.notification_value || "";

  if (t === "college" || t.includes("verif")) {
    mappedType = "verification";
  } else if (
    t === "job" ||
    t === "internship" ||
    o === "job" ||
    o === "internship" ||
    value.includes("application")
  ) {
    mappedType = "application";
  } else if (value.includes("marketplace") || value.includes("messages")) {
    mappedType = "listing";
  }

  let link: string | undefined;
  if (t === "url" && value.startsWith("/")) link = value;
  else if (t === "college") link = value === "verified" ? "/student/profile" : "/verify-college";
  else if (t === "job" || t === "internship")
    link = value.startsWith("/") ? value : "/student/applications";

  return {
    id: b.id,
    type: mappedType,
    title: b.title,
    body: b.message || "",
    createdAt: b.created_at,
    read: Boolean(b.is_read),
    link,
  };
}
