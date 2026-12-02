import { api } from "@/lib/apiClient";
import type { BackendConversation, BackendMessageItem } from "@/types/communication";
import { setState } from "./store";

/** All conversations for the signed-in user, newest activity first. */
export async function getConversations(): Promise<BackendConversation[]> {
  const res = await api.get<{ success: boolean; results: BackendConversation[] }>(
    "/messages/conversations/",
  );
  return res.results;
}

/**
 * Messages in a conversation (also marks it read). Pass `after` (ISO time of the
 * newest message you already have) to fetch only new messages when polling.
 */
export async function getConversationMessages(
  conversationId: string,
  after?: string,
): Promise<BackendMessageItem[]> {
  const qs = after ? `?after=${encodeURIComponent(after)}` : "";
  const res = await api.get<{ success: boolean; results: BackendMessageItem[] }>(
    `/messages/conversations/${conversationId}/messages/${qs}`,
  );
  return res.results;
}

export async function sendChatMessage(
  conversationId: string,
  text: string,
): Promise<BackendMessageItem> {
  const message = text.trim();
  if (!message) throw new Error("Message cannot be empty.");
  const res = await api.post<{ success: boolean; message: BackendMessageItem }>(
    `/messages/conversations/${conversationId}/messages/`,
    { message },
  );
  return res.message;
}

/** Start (or reopen) a chat about a job application. Used by both employer and student. */
export async function startApplicationChat(
  applicationId: string,
  message?: string,
): Promise<string> {
  const res = await api.post<{ success: boolean; conversation_id: string }>(
    "/messages/conversations/",
    {
      application_id: applicationId,
      message: message ?? "",
    },
  );
  return res.conversation_id;
}

/** Refresh the unread message badge. */
export async function refreshUnreadMessages(): Promise<number> {
  const res = await api.get<{ success: boolean; unread_count: number }>("/messages/unread-count/");
  setState({ unreadMessages: res.unread_count });
  return res.unread_count;
}
