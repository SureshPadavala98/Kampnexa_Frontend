import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  FileText,
  Search,
  Database,
  Trash2,
  Eye,
  Loader2,
  Download,
  ExternalLink,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { EmptyState } from "@/components/EmptyState";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { ApplicationStatusBadge, DemoNote } from "@/components/StatusBadges";
import { APPLICATION_STATUSES, statusLabel, type ApplicationStatus } from "@/data/types";
import {
  opportunityById,
  loadSampleApplications,
  withdrawApplication,
  getMyApplications,
} from "@/services/opportunityService";
import type { BackendApplicationItem } from "@/types/opportunity";
import { useKampnexa } from "@/hooks/useKampnexa";
import { formatDate, initialsOf } from "@/utils/format";

export const Route = createFileRoute("/student/applications")({
  head: () => ({
    meta: [
      { title: "My Applications — Kampnexa" },
      {
        name: "description",
        content: "Track every internship and job application you submitted through Kampnexa.",
      },
      { property: "og:title", content: "My Applications — Kampnexa" },
      {
        property: "og:description",
        content: "Track every internship and job application you submitted through Kampnexa.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ApplicationsPage,
});

type TabValue = ApplicationStatus | "all";

const TAB_ITEMS: { value: TabValue; label: string }[] = [
  { value: "all", label: "All" },
  ...APPLICATION_STATUSES.map((s) => ({ value: s.value as TabValue, label: statusLabel(s.value) })),
];

interface DisplayApplication {
  id: string;
  opportunityId: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  status: ApplicationStatus;
  appliedAt: string;
  resumeName: string;
  resumeUrl?: string | null;
  notes?: string;
  requirements: string[];
}

function ApplicationsPage() {
  const state = useKampnexa();
  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [backendApps, setBackendApps] = useState<BackendApplicationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailItem, setDetailItem] = useState<DisplayApplication | null>(null);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getMyApplications(tab, search)
      .then((res) => {
        if (!active) return;
        setBackendApps(res.results);
      })
      .catch(() => {
        // Fall back gracefully
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, search]);

  const counts = useMemo(() => {
    const map = new Map<TabValue, number>();
    const source = backendApps.length > 0 ? backendApps : state.applications;
    map.set("all", source.length);
    for (const s of APPLICATION_STATUSES) {
      map.set(s.value, source.filter((a) => a.status === s.value).length);
    }
    return map;
  }, [backendApps, state.applications]);

  const displayApps: DisplayApplication[] = useMemo(() => {
    if (backendApps.length > 0) {
      return backendApps.map((b) => ({
        id: b.id,
        opportunityId: b.opportunity.id,
        title: b.opportunity.title,
        company: b.opportunity.company,
        location: b.opportunity.location,
        workMode: b.opportunity.work_mode,
        status: b.status,
        appliedAt: b.applied_at.slice(0, 10),
        resumeName: b.resume_name || "Profile Resume",
        resumeUrl: b.resume_url,
        notes: b.notes,
        requirements: Array.isArray((b.opportunity as any).application_requirements)
          ? (b.opportunity as any).application_requirements
          : ["Resume"],
      }));
    }

    return state.applications
      .filter((a) => tab === "all" || a.status === tab)
      .map((a) => {
        const opp = opportunityById(a.opportunityId);
        return {
          id: a.id,
          opportunityId: a.opportunityId,
          title: opp?.title ?? a.opportunityId,
          company: opp?.company ?? "Campus Recruiter",
          location: opp?.location ?? "Campus",
          workMode: opp?.workMode ?? "remote",
          status: a.status,
          appliedAt: a.appliedAt,
          resumeName: a.resumeName,
          requirements: opp?.applicationRequirements ?? ["Resume"],
        };
      })
      .filter((a) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.company.toLowerCase().includes(q) ||
          a.resumeName.toLowerCase().includes(q)
        );
      });
  }, [backendApps, state.applications, tab, search]);

  const handleWithdrawConfirm = async () => {
    if (!withdrawId) return;
    setWithdrawing(true);
    try {
      await withdrawApplication(withdrawId);
      setBackendApps((prev) => prev.filter((a) => a.id !== withdrawId));
      if (detailItem?.id === withdrawId) {
        setDetailItem(null);
      }
      toast.success("Application withdrawn successfully.");
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || "Failed to withdraw application.");
    } finally {
      setWithdrawing(false);
      setWithdrawId(null);
    }
  };

  const totalCount = (backendApps.length > 0 ? backendApps.length : state.applications.length);

  if (totalCount === 0 && !loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Applications"
          description="Every application you submit through Kampnexa, tracked in one place."
        />
        <EmptyState
          icon={FileText}
          title="No applications yet"
          description="When you apply to an internship or job, it will appear here with its live status."
          actionLabel="Browse opportunities"
          actionTo="/student/opportunities"
        />
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Database className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Want to see how tracking works?
              </p>
              <p className="text-xs text-muted-foreground">
                Load demo applications with every status (Applied, Under review, Interview, Offered,
                Rejected).
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              loadSampleApplications();
              toast.info("Demo applications loaded (local data only).");
            }}
          >
            Load demo applications
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        description="Every application you submit through Kampnexa, tracked in one place."
      />

      <Tabs
        items={TAB_ITEMS.map((t) => ({ ...t, count: counts.get(t.value) }))}
        value={tab}
        onChange={setTab}
      />

      <SearchBar
        placeholder="Search by role, company or resume…"
        ariaLabel="Search applications"
        value={search}
        onChange={setSearch}
        className="max-w-md"
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="mt-2 text-sm">Syncing applications...</p>
        </div>
      ) : displayApps.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nothing in this view"
          description={
            search
              ? `No applications match “${search}”.`
              : `You have no ${statusLabel(tab as ApplicationStatus).toLowerCase()} applications.`
          }
        />
      ) : (
        <div className="space-y-3">
          {displayApps.map((app) => (
            <Card key={app.id} className="flex flex-wrap items-center gap-4 p-4">
              <span className="gradient-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-primary-foreground">
                {initialsOf(app.company)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  <Link
                    to="/student/opportunities/$opportunityId"
                    params={{ opportunityId: app.opportunityId }}
                    className="hover:text-primary"
                  >
                    {app.title}
                  </Link>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {app.company} · applied {formatDate(app.appliedAt)} · resume: {app.resumeName}
                </p>
              </div>
              <ApplicationStatusBadge status={app.status} />
              <div className="flex gap-1">
                <button
                  onClick={() => setDetailItem(app)}
                  aria-label={`View details of ${app.title}`}
                  className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setWithdrawId(app.id)}
                  aria-label={`Withdraw ${app.title}`}
                  className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={detailItem != null}
        onClose={() => setDetailItem(null)}
        title="Application details"
      >
        {detailItem ? (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-base font-semibold text-foreground">{detailItem.title}</p>
              <p className="text-muted-foreground">
                {detailItem.company} · {detailItem.location} ({detailItem.workMode})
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
                  {formatDate(detailItem.appliedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Resume attached</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-foreground">
                  <FileText className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden />
                  <span className="truncate">{detailItem.resumeName}</span>
                  {detailItem.resumeUrl ? (
                    <a
                      href={detailItem.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:text-primary/80 shrink-0"
                      title="Download resume"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Work mode</dt>
                <dd className="mt-0.5 font-medium capitalize text-foreground">
                  {detailItem.workMode}
                </dd>
              </div>
            </dl>

            {detailItem.notes ? (
              <div className="rounded-xl border border-border p-3">
                <p className="text-xs font-semibold text-foreground">Pitch / Note submitted:</p>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {detailItem.notes}
                </p>
              </div>
            ) : null}

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Application requirements
              </p>
              <ul className="list-inside list-disc text-xs text-muted-foreground">
                {detailItem.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link
                to="/student/opportunities/$opportunityId"
                params={{ opportunityId: detailItem.opportunityId }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-medium text-primary-foreground"
                onClick={() => setDetailItem(null)}
              >
                View opportunity <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:bg-destructive/10"
                onClick={() => {
                  setWithdrawId(detailItem.id);
                  setDetailItem(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Withdraw
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={withdrawId != null}
        onClose={() => !withdrawing && setWithdrawId(null)}
        title="Withdraw application"
        message="Are you sure you want to withdraw this application? This action will remove your submission."
        confirmLabel={withdrawing ? "Withdrawing..." : "Withdraw"}
        danger
        onConfirm={handleWithdrawConfirm}
      />
    </div>
  );
}
