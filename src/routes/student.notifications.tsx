import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2, FileText, Store, ShieldCheck, Sparkles, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Card } from "@/components/ui/kampnexa-badge";
import { Button } from "@/components/ui/kampnexa-button";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { EmptyState } from "@/components/EmptyState";
import { useKampnexa } from "@/hooks/useKampnexa";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "@/services/notificationService";
import { formatDate } from "@/utils/format";
import type { NotificationType } from "@/data/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Kampnexa" },
      {
        name: "description",
        content: "Stay updated on campus listings, application stages and recommendations.",
      },
      { property: "og:title", content: "Notifications — Kampnexa" },
      { property: "og:description", content: "Campus updates and notifications on Kampnexa." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: NotificationsPage,
});

const TYPE_ICONS: Record<NotificationType, typeof Bell> = {
  application: FileText,
  listing: Store,
  verification: ShieldCheck,
  recommendation: Sparkles,
};

type TabFilter = "all" | "unread";

function NotificationsPage() {
  const state = useKampnexa();
  const [activeTab, setActiveTab] = useState<TabFilter>("all");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getNotifications().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const filtered =
    activeTab === "unread" ? state.notifications.filter((n) => !n.read) : state.notifications;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Notifications"
          description="Updates on your listings, saved opportunities, application status changes, and campus alerts."
        />
        {unreadCount > 0 ? (
          <Button variant="outline" size="sm" onClick={() => markAllNotificationsAsRead()}>
            <CheckCheck className="h-4 w-4" /> Mark all as read ({unreadCount})
          </Button>
        ) : null}
      </div>

      <Tabs
        items={[
          { value: "all" as TabFilter, label: "All", count: state.notifications.length },
          { value: "unread" as TabFilter, label: "Unread", count: unreadCount },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="mt-2 text-sm">Loading notifications...</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={activeTab === "unread" ? "No unread notifications" : "No notifications yet"}
          description={
            activeTab === "unread"
              ? "You're all caught up! Switch to 'All' to review previous updates."
              : "When you receive status changes or recommendations, they will appear here."
          }
          actionLabel="Go to Dashboard"
          actionTo="/student/dashboard"
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const Icon = TYPE_ICONS[n.type] ?? Bell;
            return (
              <Card
                key={n.id}
                className={cn(
                  "flex items-start gap-4 p-4 transition-all",
                  !n.read ? "border-primary/40 bg-primary/5" : "bg-card",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    !n.read ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground",
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground text-sm">{n.title}</p>
                    {!n.read ? (
                      <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{formatDate(n.createdAt)}</p>
                </div>

                <div className="flex items-center gap-1">
                  {!n.read ? (
                    <button
                      onClick={() => markNotificationAsRead(n.id)}
                      className="rounded-lg p-2 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                      title="Mark as read"
                    >
                      <CheckCheck className="h-4 w-4" />
                    </button>
                  ) : null}
                  <button
                    onClick={() => deleteNotification(n.id)}
                    className="rounded-lg p-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                    title="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
