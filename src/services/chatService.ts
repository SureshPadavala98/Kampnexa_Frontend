import { api } from "@/lib/apiClient";
import type {
  BackendConversation,
  BackendMessageItem,
  CreateConversationPayload,
} from "@/types/communication";
import { getState, setState } from "./store";

/** Fetch all active conversations for the authenticated user. */
export async function getConversations(): Promise<BackendConversation[]> {
  try {
    const res = await api.get<{ success: boolean; results: BackendConversation[] }>(
      "/messages/conversations/",
    );
    return res.results;
  } catch {
    // Return fallback local conversations
    const local = getState().messages;
    return local.map((c) => ({
      id: c.id,
      conversation_type: "direct",
      context_type: c.aboutListingId ? "marketplace" : "general",
      title: c.aboutListingId ? `Marketplace: ${c.aboutListingId}` : "",
      with_user: {
        user_id: "demo-peer",
        username: c.withName.toLowerCase().replace(/\s+/g, "_"),
        name: c.withName,
        role: "student",
      },
      last_message: c.messages.length > 0 ? {
        id: `msg-${Date.now()}`,
        sender_id: c.messages[c.messages.length - 1].from === "me" ? "me" : "them",
        sender_name: c.messages[c.messages.length - 1].from === "me" ? "Me" : c.withName,
        message_type: "text",
        message: c.messages[c.messages.length - 1].text,
        created_at: new Date().toISOString(),
      } : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      participants: [],
    }));
  }
}

/** Create or retrieve an existing direct conversation with another user. */
export async function createConversation(
  payload: CreateConversationPayload,
): Promise<{ success: boolean; conversation_id: string; already_exists: boolean }> {
  try {
    return await api.post<{ success: boolean; conversation_id: string; already_exists: boolean }>(
      "/messages/conversations/",
      payload,
    );
  } catch (err: any) {
    if (err?.status && err.status >= 400 && err.status < 500) {
      throw err;
    }
    // Fallback: create mock conversation locally
    const newId = `c-mock-${Date.now()}`;
    const now = new Date();
    const timeStr = `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
    setState((prev) => ({
      messages: [
        {
          id: newId,
          withName: payload.title || "Campus Member",
          aboutListingId: payload.title,
          messages: payload.message ? [{ from: "me", text: payload.message, at: timeStr }] : [],
        },
        ...prev.messages,
      ],
    }));
    return { success: true, conversation_id: newId, already_exists: false };
  }
}

/** Fetch messages in an active conversation. */
export async function getConversationMessages(
  conversationId: string,
): Promise<BackendMessageItem[]> {
  try {
    const res = await api.get<{ success: boolean; results: BackendMessageItem[] }>(
      `/messages/conversations/${conversationId}/messages/`,
    );
    return res.results;
  } catch {
    const conv = getState().messages.find((c) => c.id === conversationId);
    if (!conv) return [];
    return conv.messages.map((m, idx) => ({
      id: `local-msg-${idx}`,
      sender_id: m.from === "me" ? "me" : "them",
      sender_name: m.from === "me" ? "Me" : conv.withName,
      message_type: "text",
      message: m.text,
      created_at: new Date().toISOString(),
    }));
  }
}

/** Send a message in an existing conversation. */
export async function sendChatMessage(
  conversationId: string,
  messageText: string,
): Promise<BackendMessageItem> {
  const text = messageText.trim();
  if (!text) throw new Error("Message cannot be empty.");

  try {
    const res = await api.post<{
      success: boolean;
      message: BackendMessageItem;
    }>(`/messages/conversations/${conversationId}/messages/`, {
      message: text,
      message_type: "text",
    });
    return res.message;
  } catch (err: any) {
    if (err?.status && err.status >= 400 && err.status < 500) {
      throw err;
    }
    // Fallback
    const now = new Date();
    const timeStr = `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
    setState((prev) => ({
      messages: prev.messages.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, { from: "me", text, at: timeStr }] }
          : c,
      ),
    }));
    return {
      id: `msg-${Date.now()}`,
      sender_id: "me",
      sender_name: "Me",
      message_type: "text",
      message: text,
      created_at: now.toISOString(),
    };
  }
}
