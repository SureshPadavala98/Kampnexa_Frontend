import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  Trash2,
  FileText,
  Store,
  ShieldCheck,
  Sparkles,
  Loader2,
  ChevronRight,
} from "lucide-react";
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
import { errorMessage } from "@/lib/apiClient";
import { formatDateTime } from "@/utils/format";
import type { NotificationItem, NotificationType } from "@/data/types";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<NotificationType, typeof Bell> = {
  application: FileText,
  listing: Store,
  verification: ShieldCheck,
  recommendation: Sparkles,
};

type TabFilter = "all" | "unread";

/** Notification inbox shared by the student and employer portals. */
export function NotificationsView({ homePath }: { homePath: string }) {
  const state = useKampnexa();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getNotifications()
      .catch((err) => active && setError(errorMessage(err, "Couldn't load notifications.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const filtered =
    activeTab === "unread" ? state.notifications.filter((n) => !n.read) : state.notifications;

  const run = (p: Promise<unknown>) => p.catch((err) => toast.error(errorMessage(err)));

  const open = (n: NotificationItem) => {
    if (!n.read) run(markNotificationAsRead(n.id));
    if (n.link) navigate({ to: n.link });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title="Notifications"
          description="Status changes, messages and account updates."
        />
        {unreadCount > 0 ? (
          <Button variant="outline" size="sm" onClick={() => run(markAllNotificationsAsRead())}>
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

      {loading && state.notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="mt-2 text-sm">Loading notifications…</p>
        </div>
      ) : error && state.notifications.length === 0 ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={activeTab === "unread" ? "No unread notifications" : "No notifications yet"}
          description={
            activeTab === "unread"
              ? "You're all caught up."
              : "Updates about your account and activity will appear here."
          }
          actionLabel="Go to dashboard"
          actionTo={homePath}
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

                <button
                  type="button"
                  onClick={() => open(n)}
                  className={cn(
                    "min-w-0 flex-1 text-left",
                    n.link ? "cursor-pointer" : "cursor-default",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">{n.title}</p>
                    {!n.read ? (
                      <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                    ) : null}
                  </div>
                  {n.body ? <p className="mt-1 text-sm text-muted-foreground">{n.body}</p> : null}
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    {formatDateTime(n.createdAt)}
                    {n.link ? (
                      <span className="inline-flex items-center font-medium text-primary">
                        · Open <ChevronRight className="h-3 w-3" />
                      </span>
                    ) : null}
                  </p>
                </button>

                <div className="flex items-center gap-1">
                  {!n.read ? (
                    <button
                      onClick={() => run(markNotificationAsRead(n.id))}
                      className="rounded-lg p-2 text-primary transition-colors hover:bg-primary/10"
                      title="Mark as read"
                      aria-label="Mark as read"
                    >
                      <CheckCheck className="h-4 w-4" />
                    </button>
                  ) : null}
                  <button
                    onClick={() => run(deleteNotification(n.id))}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    title="Delete notification"
                    aria-label="Delete notification"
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
