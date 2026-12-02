import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  Send,
  ArrowLeft,
  Store,
  ShieldCheck,
  Loader2,
  BriefcaseBusiness,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/kampnexa-button";
import { Input } from "@/components/ui/kampnexa-input";
import { EmptyState } from "@/components/EmptyState";
import { useKampnexa } from "@/hooks/useKampnexa";
import {
  getConversations,
  getConversationMessages,
  sendChatMessage,
  refreshUnreadMessages,
} from "@/services/chatService";
import type { BackendConversation, BackendMessageItem } from "@/types/communication";
import type { ChatMessage } from "@/data/types";
import { errorMessage } from "@/lib/apiClient";
import { formatINR, initialsOf } from "@/utils/format";
import { cn } from "@/lib/utils";

const THREAD_POLL_MS = 5_000;
const LIST_POLL_MS = 20_000;
const MAX_LENGTH = 2000;

function shortTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function participantName(c: BackendConversation): string {
  return c.with_user?.name || c.with_user?.username || "Kampnexa user";
}

/**
 * Two-pane inbox used by both portals. `portal` decides where context links point
 * (a student opens the listing / their applications; an employer opens the applicant).
 */
export function MessagesView({
  portal,
  initialConversationId,
  onSelect,
}: {
  portal: "student" | "employer";
  initialConversationId?: string;
  onSelect?: (conversationId: string) => void;
}) {
  const state = useKampnexa();
  const myId = state.user?.id;
  const [conversations, setConversations] = useState<BackendConversation[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(Boolean(initialConversationId));
  const lastAtRef = useRef<string | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);

  const toChat = useCallback(
    (m: BackendMessageItem): ChatMessage => ({
      id: m.id,
      from: myId && m.sender_id === myId ? "me" : "them",
      text: m.message,
      at: m.created_at,
    }),
    [myId],
  );

  const loadConversations = useCallback(async () => {
    try {
      const list = await getConversations();
      setConversations(list);
      setListError(null);
      return list;
    } catch (err) {
      setListError(errorMessage(err, "Couldn't load your conversations."));
      setConversations((prev) => prev ?? []);
      return null;
    }
  }, []);

  // Conversation list: load, auto-select, and poll.
  useEffect(() => {
    let active = true;
    loadConversations().then((list) => {
      if (!active || !list) return;
      setSelectedId((current) => {
        if (current && list.some((c) => c.id === current)) return current;
        const first = list[0];
        if (typeof window !== "undefined" && window.innerWidth >= 1024 && first) return first.id;
        return current && list.length === 0 ? current : null;
      });
    });
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") loadConversations();
    }, LIST_POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [loadConversations]);

  // Selected thread: initial load, then poll for new messages only.
  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    setMessages([]);
    lastAtRef.current = undefined;
    setLoadingMsgs(true);

    getConversationMessages(selectedId)
      .then((items) => {
        if (!active) return;
        setMessages(items.map(toChat));
        lastAtRef.current = items.at(-1)?.created_at;
        setConversations(
          (prev) => prev?.map((c) => (c.id === selectedId ? { ...c, unread_count: 0 } : c)) ?? prev,
        );
        refreshUnreadMessages().catch(() => null);
      })
      .catch((err) => active && toast.error(errorMessage(err, "Couldn't load messages.")))
      .finally(() => active && setLoadingMsgs(false));

    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible" || !lastAtRef.current) return;
      try {
        const fresh = await getConversationMessages(selectedId, lastAtRef.current);
        if (!active || fresh.length === 0) return;
        lastAtRef.current = fresh.at(-1)?.created_at ?? lastAtRef.current;
        setMessages((prev) => {
          const known = new Set(prev.map((m) => m.id));
          return [...prev, ...fresh.filter((m) => !known.has(m.id)).map(toChat)];
        });
        refreshUnreadMessages().catch(() => null);
      } catch {
        // transient; next tick retries
      }
    }, THREAD_POLL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedId, toChat]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const select = (id: string) => {
    setSelectedId(id);
    setMobileThreadOpen(true);
    onSelect?.(id);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!selectedId || !text || sending) return;
    setSending(true);
    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, from: "me", text, at: new Date().toISOString() },
    ]);
    setReplyText("");
    try {
      const saved = await sendChatMessage(selectedId, text);
      lastAtRef.current = saved.created_at;
      setMessages((prev) => prev.map((m) => (m.id === tempId ? toChat(saved) : m)));
      setConversations(
        (prev) =>
          prev
            ?.map((c) =>
              c.id === selectedId ? { ...c, last_message: saved, updated_at: saved.created_at } : c,
            )
            .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || "")) ?? prev,
      );
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setReplyText(text);
      toast.error(errorMessage(err, "Failed to send message."));
    } finally {
      setSending(false);
    }
  };

  if (conversations === null) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-border bg-card">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (conversations.length === 0) {
    return listError ? (
      <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
        {listError}
      </div>
    ) : (
      <EmptyState
        icon={MessageSquare}
        title="No conversations yet"
        description={
          portal === "student"
            ? "Contact a seller from a listing, or message an employer from your applications. Your chats appear here."
            : "Message an applicant from their application page. Your chats appear here."
        }
        actionLabel={portal === "student" ? "Browse marketplace" : "View applications"}
        actionTo={portal === "student" ? "/student/marketplace" : "/employer/applications"}
      />
    );
  }

  const active = conversations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="grid h-[calc(100dvh-14.5rem)] min-h-[420px] overflow-hidden rounded-2xl border border-border bg-card shadow-soft lg:h-[640px] lg:grid-cols-[320px_1fr]">
      <aside
        className={cn(
          "flex flex-col border-r border-border bg-card",
          mobileThreadOpen ? "hidden lg:flex" : "flex",
        )}
      >
        <div className="border-b border-border p-4">
          <h2 className="text-sm font-semibold text-foreground">Conversations</h2>
          <p className="text-xs text-muted-foreground">{conversations.length} total</p>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {conversations.map((c) => {
            const isSelected = c.id === selectedId;
            const name = participantName(c);
            return (
              <button
                key={c.id}
                onClick={() => select(c.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors",
                  isSelected ? "bg-primary/10" : "hover:bg-secondary",
                )}
              >
                <span className="gradient-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                  {initialsOf(name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{name}</p>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {shortTime(c.last_message?.created_at || c.updated_at)}
                    </span>
                  </div>
                  {c.context ? (
                    <p className="truncate text-xs font-medium text-primary">
                      Re: {c.context.title}
                    </p>
                  ) : c.title ? (
                    <p className="truncate text-xs font-medium text-primary">{c.title}</p>
                  ) : null}
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-muted-foreground">
                      {c.last_message
                        ? `${myId && c.last_message.sender_id === myId ? "You: " : ""}${c.last_message.message}`
                        : "No messages yet"}
                    </p>
                    {c.unread_count > 0 && !isSelected ? (
                      <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        {c.unread_count}
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="border-t border-border p-3 text-center">
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-success" />
            Keep chats on Kampnexa. Never share OTPs or pay in advance.
          </p>
        </div>
      </aside>

      <section
        className={cn(
          "flex min-h-0 flex-col bg-background",
          mobileThreadOpen ? "flex" : "hidden lg:flex",
        )}
      >
        {active ? (
          <>
            <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={() => setMobileThreadOpen(false)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-secondary lg:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <span className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                  {initialsOf(participantName(active))}
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-foreground">
                    {participantName(active)}
                  </h3>
                  <p className="text-[11px] capitalize text-muted-foreground">
                    {active.with_user?.role ? active.with_user.role.toLowerCase() : "Kampnexa user"}
                  </p>
                </div>
              </div>
              <ContextChip conversation={active} portal={portal} />
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {loadingMsgs && messages.length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-xs text-muted-foreground">
                  <p>Say hello to {participantName(active)}.</p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.from === "me";
                  return (
                    <div
                      key={m.id}
                      className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                          isMe
                            ? "gradient-primary rounded-br-none text-primary-foreground shadow-sm"
                            : "rounded-bl-none bg-secondary text-foreground",
                          m.id.startsWith("temp-") && "opacity-70",
                        )}
                      >
                        {m.text}
                      </div>
                      <span className="mt-1 text-[10px] text-muted-foreground">
                        {shortTime(m.at)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSend} className="flex gap-2 border-t border-border bg-card p-3">
              <Input
                placeholder={`Message ${participantName(active)}…`}
                value={replyText}
                maxLength={MAX_LENGTH}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1"
                aria-label="Message"
              />
              <Button type="submit" disabled={!replyText.trim() || sending}>
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Send
                  </>
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
            Select a conversation to start reading.
          </div>
        )}
      </section>
    </div>
  );
}

function ContextChip({
  conversation,
  portal,
}: {
  conversation: BackendConversation;
  portal: "student" | "employer";
}) {
  const ctx = conversation.context;
  if (!ctx) return null;
  const chip =
    "flex shrink-0 items-center gap-2 rounded-xl bg-secondary px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent";

  if (ctx.kind === "product") {
    return portal === "student" ? (
      <Link to="/student/marketplace/$listingId" params={{ listingId: ctx.id }} className={chip}>
        <Store className="h-3.5 w-3.5 text-primary" />
        <span className="hidden max-w-[140px] truncate sm:inline">{ctx.title}</span>
        <span className="font-bold text-primary">{formatINR(Number(ctx.price))}</span>
      </Link>
    ) : null;
  }

  return portal === "employer" ? (
    <Link
      to="/employer/applications/$applicationId"
      params={{ applicationId: ctx.id }}
      className={chip}
    >
      <BriefcaseBusiness className="h-3.5 w-3.5 text-primary" />
      <span className="hidden max-w-[160px] truncate sm:inline">{ctx.title}</span>
    </Link>
  ) : (
    <Link
      to="/student/opportunities/$opportunityId"
      params={{ opportunityId: ctx.opportunity_id }}
      className={chip}
    >
      <BriefcaseBusiness className="h-3.5 w-3.5 text-primary" />
      <span className="hidden max-w-[160px] truncate sm:inline">
        {ctx.title} · {ctx.company}
      </span>
    </Link>
  );
}
