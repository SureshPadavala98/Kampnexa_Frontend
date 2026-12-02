import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  FileText,
  Search,
  Trash2,
  Eye,
  Loader2,
  Download,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { EmptyState } from "@/components/EmptyState";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { ApplicationStatusBadge } from "@/components/StatusBadges";
import { APPLICATION_STATUSES, statusLabel, type ApplicationStatus } from "@/data/types";
import {
  withdrawApplication,
  getMyApplications,
  getApplicationStats,
} from "@/services/opportunityService";
import { startApplicationChat } from "@/services/chatService";
import type { BackendApplicationItem } from "@/types/opportunity";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/apiClient";
import { formatDate, initialsOf } from "@/utils/format";

export const Route = createFileRoute("/student/applications")({
  head: () => ({
    meta: [
      { title: "My Applications — Kampnexa" },
      {
        name: "description",
        content: "Track every internship and job application you submitted through Kampnexa.",
      },
    ],
  }),
  component: ApplicationsPage,
});

type TabValue = ApplicationStatus | "all";

const TAB_ITEMS: { value: TabValue; label: string }[] = [
  { value: "all", label: "All" },
  ...APPLICATION_STATUSES.map((s) => ({ value: s.value as TabValue, label: s.label })),
];

const WITHDRAWABLE: ApplicationStatus[] = ["applied", "under-review", "interview"];

function ApplicationsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 350);
  const [apps, setApps] = useState<BackendApplicationItem[]>([]);
  const [counts, setCounts] = useState<Partial<Record<TabValue, number>>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [detailItem, setDetailItem] = useState<BackendApplicationItem | null>(null);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [chatLoading, setChatLoading] = useState<string | null>(null);

  useEffect(() => {
    getApplicationStats()
      .then(setCounts)
      .catch(() => null);
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    getMyApplications(tab, debouncedSearch)
      .then((res) => active && setApps(res.results))
      .catch((err) => active && setLoadError(errorMessage(err, "Couldn't load your applications.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [tab, debouncedSearch, reloadKey]);

  const handleWithdrawConfirm = async () => {
    if (!withdrawId) return;
    setWithdrawing(true);
    try {
      await withdrawApplication(withdrawId);
      setApps((prev) => prev.filter((a) => a.id !== withdrawId));
      if (detailItem?.id === withdrawId) setDetailItem(null);
      getApplicationStats()
        .then(setCounts)
        .catch(() => null);
      toast.success("Application withdrawn.");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to withdraw application."));
    } finally {
      setWithdrawing(false);
      setWithdrawId(null);
    }
  };

  const messageEmployer = async (applicationId: string) => {
    setChatLoading(applicationId);
    try {
      const conversationId = await startApplicationChat(applicationId);
      navigate({ to: "/student/messages", search: { c: conversationId } });
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't open the chat."));
    } finally {
      setChatLoading(null);
    }
  };

  const noApplicationsAtAll =
    !loading && !loadError && (counts.all ?? apps.length) === 0 && !debouncedSearch;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        description="Every application you submit through Kampnexa, tracked in one place."
      />

      {noApplicationsAtAll ? (
        <EmptyState
          icon={FileText}
          title="No applications yet"
          description="When you apply to an internship or job, it will appear here with its live status."
          actionLabel="Browse opportunities"
          actionTo="/student/opportunities"
        />
      ) : (
        <>
          <Tabs
            items={TAB_ITEMS.map((t) => ({ ...t, count: counts[t.value] }))}
            value={tab}
            onChange={setTab}
          />

          <SearchBar
            placeholder="Search by role or company…"
            ariaLabel="Search applications"
            value={search}
            onChange={setSearch}
            className="max-w-md"
          />

          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
              <p className="mt-2 text-sm">Loading applications…</p>
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
              {loadError}{" "}
              <button
                className="font-semibold underline"
                onClick={() => setReloadKey((k) => k + 1)}
              >
                Try again
              </button>
            </div>
          ) : apps.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Nothing in this view"
              description={
                debouncedSearch
                  ? `No applications match “${debouncedSearch}”.`
                  : `You have no ${statusLabel(tab as ApplicationStatus).toLowerCase()} applications.`
              }
            />
          ) : (
            <div className="space-y-3">
              {apps.map((app) => (
                <Card key={app.id} className="flex flex-wrap items-center gap-4 p-4">
                  <span className="gradient-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-primary-foreground">
                    {initialsOf(app.opportunity.company)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      <Link
                        to="/student/opportunities/$opportunityId"
                        params={{ opportunityId: app.opportunity.id }}
                        className="hover:text-primary"
                      >
                        {app.opportunity.title}
                      </Link>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {app.opportunity.company} · applied {formatDate(app.applied_at)}
                      {app.status_updated_at
                        ? ` · updated ${formatDate(app.status_updated_at)}`
                        : ""}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={app.status} />
                  <div className="flex gap-1">
                    <button
                      onClick={() => messageEmployer(app.id)}
                      aria-label={`Message ${app.opportunity.company}`}
                      title="Message employer"
                      disabled={chatLoading === app.id}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-50"
                    >
                      {chatLoading === app.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => setDetailItem(app)}
                      aria-label={`View details of ${app.opportunity.title}`}
                      title="Details"
                      className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {WITHDRAWABLE.includes(app.status) ? (
                      <button
                        onClick={() => setWithdrawId(app.id)}
                        aria-label={`Withdraw ${app.opportunity.title}`}
                        title="Withdraw"
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={detailItem != null}
        onClose={() => setDetailItem(null)}
        title="Application details"
      >
        {detailItem ? (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-base font-semibold text-foreground">
                {detailItem.opportunity.title}
              </p>
              <p className="text-muted-foreground">
                {detailItem.opportunity.company}
                {detailItem.opportunity.location ? ` · ${detailItem.opportunity.location}` : ""} (
                {detailItem.opportunity.work_mode})
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-secondary/60 p-4">
              <div>
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd className="mt-0.5">
                  <ApplicationStatusBadge status={detailItem.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Applied on</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(detailItem.applied_at)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Resume attached</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-foreground">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                  <span className="truncate">{detailItem.resume_name || "Resume"}</span>
                  {detailItem.resume_url ? (
                    <a
                      href={detailItem.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-primary hover:text-primary/80"
                      title="Download resume"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </dd>
              </div>
            </dl>

            {detailItem.notes ? (
              <div className="rounded-xl border border-border p-3">
                <p className="text-xs font-semibold text-foreground">Your note to the employer</p>
                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                  {detailItem.notes}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex gap-2">
                <Link
                  to="/student/opportunities/$opportunityId"
                  params={{ opportunityId: detailItem.opportunity.id }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-medium text-primary-foreground"
                  onClick={() => setDetailItem(null)}
                >
                  View opportunity <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <Button size="sm" variant="outline" onClick={() => messageEmployer(detailItem.id)}>
                  <MessageCircle className="h-3.5 w-3.5" /> Message
                </Button>
              </div>
              {WITHDRAWABLE.includes(detailItem.status) ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    setWithdrawId(detailItem.id);
                    setDetailItem(null);
                  }}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Withdraw
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={withdrawId != null}
        onClose={() => !withdrawing && setWithdrawId(null)}
        title="Withdraw application"
        message="Withdraw this application? The employer will be notified and you can apply again later if the role is still open."
        confirmLabel={withdrawing ? "Withdrawing..." : "Withdraw"}
        danger
        onConfirm={handleWithdrawConfirm}
      />
    </div>
  );
}
