import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MessageSquare, Send, ArrowLeft, Store, ShieldCheck, User } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Card } from "@/components/ui/kampnexa-badge";
import { Button } from "@/components/ui/kampnexa-button";
import { Input } from "@/components/ui/kampnexa-input";
import { EmptyState } from "@/components/EmptyState";
import { useKampnexa } from "@/hooks/useKampnexa";
import { sendMessage } from "@/services/store";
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

function MessagesPage() {
  const state = useKampnexa();
  const [selectedId, setSelectedId] = useState<string | null>(
    state.messages.length > 0 ? (state.messages[0]?.id ?? null) : null,
  );
  const [replyText, setReplyText] = useState("");
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);

  const activeConv = state.messages.find((c) => c.id === selectedId) || null;
  const listing = activeConv?.aboutListingId ? listingById(activeConv.aboutListingId) : null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !replyText.trim()) return;
    sendMessage(activeConv.id, replyText);
    setReplyText("");
  };

  const handleSelectConv = (id: string) => {
    setSelectedId(id);
    setMobileThreadOpen(true);
  };

  if (state.messages.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Messages"
          description="In-app communication between verified students for safe on-campus handovers."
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
        description="In-app communication between verified students for safe on-campus handovers."
      />

      <div className="grid h-[640px] overflow-hidden rounded-2xl border border-border bg-card shadow-soft lg:grid-cols-[320px_1fr]">
        {/* Left column: Conversation list */}
        <aside
          className={cn(
            "flex flex-col border-r border-border bg-card",
            mobileThreadOpen ? "hidden lg:flex" : "flex",
          )}
        >
          <div className="border-b border-border p-4">
            <h2 className="text-sm font-semibold text-foreground">Conversations</h2>
            <p className="text-xs text-muted-foreground">{state.messages.length} chats</p>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {state.messages.map((c) => {
              const lastMsg = c.messages[c.messages.length - 1];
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
                      {lastMsg ? (
                        <span className="text-[10px] text-muted-foreground">
                          {lastMsg.at.slice(-5)}
                        </span>
                      ) : null}
                    </div>
                    {convListing ? (
                      <p className="truncate text-xs font-medium text-primary">
                        Re: {convListing.title}
                      </p>
                    ) : null}
                    <p className="truncate text-xs text-muted-foreground">
                      {lastMsg ? lastMsg.text : "No messages yet"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-border p-3 text-center">
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              Chats stay local on this device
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
                      Verified student · on-campus meetup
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
                {activeConv.messages.map((m, i) => {
                  const isMe = m.from === "me";
                  return (
                    <div
                      key={i}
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
                })}
              </div>

              {/* Reply Input Bar */}
              <form onSubmit={handleSend} className="flex gap-2 border-t border-border bg-card p-3">
                <Input
                  placeholder={`Reply to ${activeConv.withName}…`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" disabled={!replyText.trim()}>
                  <Send className="h-4 w-4" /> Send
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
