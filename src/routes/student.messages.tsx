import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  Send,
  ArrowLeft,
  Store,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Input } from "@/components/ui/kampnexa-input";
import { EmptyState } from "@/components/EmptyState";
import { useKampnexa } from "@/hooks/useKampnexa";
import {
  getConversations,
  getConversationMessages,
  sendChatMessage,
} from "@/services/chatService";
import type { BackendConversation } from "@/types/communication";
import { listingById } from "@/services/marketplaceService";
import { formatINR, initialsOf } from "@/utils/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/messages")({
  head: () => ({
    meta: [
      { title: "Messages — Kampnexa" },
      {
        name: "description",
        content: "Chat securely with student buyers and sellers on your campus.",
      },
      { property: "og:title", content: "Messages — Kampnexa" },
      { property: "og:description", content: "Campus in-app messaging on Kampnexa." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MessagesPage,
});

interface ChatMessage {
  id: string;
  from: "me" | "them";
  text: string;
  at: string;
}

interface ChatConversation {
  id: string;
  withName: string;
  role?: string;
  aboutListingId?: string;
  lastMessage?: string;
  lastTime?: string;
}

function MessagesPage() {
  const state = useKampnexa();
  const [conversations, setConversations] = useState<BackendConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = state.user?.id;

  // Load conversations on mount
  useEffect(() => {
    let active = true;
    setLoadingConvs(true);
    getConversations()
      .then((res) => {
        if (!active) return;
        setConversations(res);
        if (res.length > 0 && !selectedId) {
          setSelectedId(res[0].id);
        }
      })
      .catch(() => {
        // Fallback handled by service
      })
      .finally(() => {
        if (active) setLoadingConvs(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Load messages for selected conversation
  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    setLoadingMsgs(true);

    getConversationMessages(selectedId)
      .then((items) => {
        if (!active) return;
        const mapped: ChatMessage[] = items.map((m) => {
          const isMe =
            m.sender_id === "me" ||
            (currentUserId ? m.sender_id === currentUserId : false) ||
            (m.sender_username && state.user?.username === m.sender_username);
          return {
            id: m.id,
            from: isMe ? "me" : "them",
            text: m.message,
            at: m.created_at ? m.created_at.slice(11, 16) : "",
          };
        });
        setMessages(mapped);
      })
      .catch(() => {
        // Fallback handled by service
      })
      .finally(() => {
        if (active) setLoadingMsgs(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, currentUserId, state.user?.username]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Display conversation list (combining backend + store fallback)
  const displayConvs: ChatConversation[] =
    conversations.length > 0
      ? conversations.map((c) => ({
          id: c.id,
          withName: c.with_user?.name || c.with_user?.username || "Campus Member",
          role: c.with_user?.role,
          aboutListingId: c.context_type === "marketplace" ? c.title : undefined,
          lastMessage: c.last_message?.message,
          lastTime: c.last_message?.created_at ? c.last_message.created_at.slice(11, 16) : undefined,
        }))
      : state.messages.map((c) => {
          const lastMsg = c.messages[c.messages.length - 1];
          return {
            id: c.id,
            withName: c.withName,
            aboutListingId: c.aboutListingId,
            lastMessage: lastMsg?.text,
            lastTime: lastMsg ? lastMsg.at.slice(-5) : undefined,
          };
        });

  const activeConv = displayConvs.find((c) => c.id === selectedId) || null;
  const listing = activeConv?.aboutListingId ? listingById(activeConv.aboutListingId) : null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim() || sending) return;

    const text = replyText.trim();
    setReplyText("");
    setSending(true);

    const optimistic: ChatMessage = {
      id: `temp-${Date.now()}`,
      from: "me",
      text,
      at: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      await sendChatMessage(selectedId, text);
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  const handleSelectConv = (id: string) => {
    setSelectedId(id);
    setMobileThreadOpen(true);
  };

  if (displayConvs.length === 0 && !loadingConvs) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Messages"
          description="In-app communication between verified students and campus recruiters."
        />
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="When you contact a seller or a student messages you about an item, conversations appear here."
          actionLabel="Browse Marketplace"
          actionTo="/student/marketplace"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="In-app communication between verified students and campus recruiters for safe on-campus collaboration."
      />

      <div className="grid h-[calc(100dvh-14.5rem)] min-h-[420px] overflow-hidden rounded-2xl border border-border bg-card shadow-soft lg:h-[640px] lg:grid-cols-[320px_1fr]">
        {/* Left column: Conversation list */}
        <aside
          className={cn(
            "flex flex-col border-r border-border bg-card",
            mobileThreadOpen ? "hidden lg:flex" : "flex",
          )}
        >
          <div className="border-b border-border p-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Conversations</h2>
              <p className="text-xs text-muted-foreground">{displayConvs.length} active</p>
            </div>
            {loadingConvs ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {displayConvs.map((c) => {
              const isSelected = c.id === selectedId;
              const convListing = c.aboutListingId ? listingById(c.aboutListingId) : null;

              return (
                <button
                  key={c.id}
                  onClick={() => handleSelectConv(c.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors",
                    isSelected
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-secondary text-foreground",
                  )}
                >
                  <span className="gradient-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                    {initialsOf(c.withName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="truncate text-sm font-semibold text-foreground">{c.withName}</p>
                      {c.lastTime ? (
                        <span className="text-[10px] text-muted-foreground">
                          {c.lastTime}
                        </span>
                      ) : null}
                    </div>
                    {convListing ? (
                      <p className="truncate text-xs font-medium text-primary">
                        Re: {convListing.title}
                      </p>
                    ) : null}
                    <p className="truncate text-xs text-muted-foreground">
                      {c.lastMessage || "No messages yet"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-border p-3 text-center">
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              Verified end-to-end messaging
            </p>
          </div>
        </aside>

        {/* Right column: Active conversation thread */}
        <section
          className={cn(
            "flex flex-col bg-background",
            mobileThreadOpen ? "flex" : "hidden lg:flex",
          )}
        >
          {activeConv ? (
            <>
              {/* Thread Header */}
              <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setMobileThreadOpen(false)}
                    className="rounded-lg p-1 text-muted-foreground hover:bg-secondary lg:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <span className="gradient-primary flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                    {initialsOf(activeConv.withName)}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{activeConv.withName}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      {activeConv.role ? `Verified ${activeConv.role}` : "Verified campus member"} · On-campus
                    </p>
                  </div>
                </div>

                {listing ? (
                  <Link
                    to="/student/marketplace/$listingId"
                    params={{ listingId: listing.id }}
                    className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    <Store className="h-3.5 w-3.5 text-primary" />
                    <span className="hidden sm:inline truncate max-w-[140px]">{listing.title}</span>
                    <span className="font-bold text-primary">{formatINR(listing.price)}</span>
                  </Link>
                ) : null}
              </div>

              {/* Message List */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {loadingMsgs && messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-center text-xs text-muted-foreground">
                    <p>Start the conversation with {activeConv.withName} below!</p>
                  </div>
                ) : (
                  messages.map((m, i) => {
                    const isMe = m.from === "me";
                    return (
                      <div
                        key={m.id || i}
                        className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
                      >
                        <div
                          className={cn(
                            "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                            isMe
                              ? "gradient-primary text-primary-foreground shadow-sm rounded-br-none"
                              : "bg-secondary text-foreground rounded-bl-none",
                          )}
                        >
                          {m.text}
                        </div>
                        <span className="mt-1 text-[10px] text-muted-foreground">{m.at}</span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply Input Bar */}
              <form onSubmit={handleSend} className="flex gap-2 border-t border-border bg-card p-3">
                <Input
                  placeholder={`Reply to ${activeConv.withName}…`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={sending}
                  className="flex-1"
                />
                <Button type="submit" disabled={!replyText.trim() || sending}>
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-1" /> Send
                    </>
                  )}
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-muted-foreground">
              <p>Select a conversation from the left to start reading.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
