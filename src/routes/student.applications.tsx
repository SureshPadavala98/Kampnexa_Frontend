import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FileText, Search, Database, Trash2, Eye } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { EmptyState } from "@/components/EmptyState";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { ApplicationStatusBadge, DemoNote } from "@/components/StatusBadges";
import { APPLICATION_STATUSES, statusLabel, type ApplicationStatus } from "@/data/types";
import { opportunityById } from "@/services/opportunityService";
import { loadSampleApplications, withdrawApplication } from "@/services/opportunityService";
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

function ApplicationsPage() {
  const state = useKampnexa();
  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = new Map<TabValue, number>();
    map.set("all", state.applications.length);
    for (const s of APPLICATION_STATUSES) {
      map.set(s.value, state.applications.filter((a) => a.status === s.value).length);
    }
    return map;
  }, [state.applications]);

  const filtered = useMemo(() => {
    let apps = state.applications;
    if (tab !== "all") apps = apps.filter((a) => a.status === tab);
    if (search) {
      const q = search.toLowerCase();
      apps = apps.filter((a) => {
        const opp = opportunityById(a.opportunityId);
        return (
          opp?.title.toLowerCase().includes(q) ||
          opp?.company.toLowerCase().includes(q) ||
          a.resumeName.toLowerCase().includes(q)
        );
      });
    }
    return apps;
  }, [state.applications, tab, search]);

  const detailApp = detailId ? state.applications.find((a) => a.id === detailId) : null;
  const detailOpp = detailApp ? opportunityById(detailApp.opportunityId) : null;

  if (state.applications.length === 0) {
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

      {filtered.length === 0 ? (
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
          {filtered.map((app) => {
            const opp = opportunityById(app.opportunityId);
            return (
              <Card key={app.id} className="flex flex-wrap items-center gap-4 p-4">
                <span className="gradient-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-primary-foreground">
                  {opp ? initialsOf(opp.company) : "?"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {opp ? (
                      <Link
                        to="/student/opportunities/$opportunityId"
                        params={{ opportunityId: opp.id }}
                        className="hover:text-primary"
                      >
                        {opp.title}
                      </Link>
                    ) : (
                      app.opportunityId
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {opp?.company ?? "Unknown employer"} · applied {formatDate(app.appliedAt)} ·
                    resume: {app.resumeName}
                  </p>
                </div>
                <ApplicationStatusBadge status={app.status} />
                <div className="flex gap-1">
                  <button
                    onClick={() => setDetailId(app.id)}
                    aria-label={`View details of ${opp?.title ?? "application"}`}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setWithdrawId(app.id)}
                    aria-label={`Withdraw ${opp?.title ?? "application"}`}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <DemoNote>
        Applications shown here live only on this device. No employer or platform received them.
      </DemoNote>

      {/* Detail modal */}
      <Modal open={detailApp != null} onClose={() => setDetailId(null)} title="Application details">
        {detailApp && detailOpp ? (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-base font-semibold text-foreground">{detailOpp.title}</p>
              <p className="text-muted-foreground">
                {detailOpp.company} · {detailOpp.location}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-secondary/60 p-4">
              <div>
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd className="mt-0.5">
                  <ApplicationStatusBadge status={detailApp.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Applied on</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDate(detailApp.appliedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Resume attached</dt>
                <dd className="mt-0.5 truncate font-medium text-foreground">
                  {detailApp.resumeName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Work mode</dt>
                <dd className="mt-0.5 font-medium capitalize text-foreground">
                  {detailOpp.workMode}
                </dd>
              </div>
            </dl>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Application requirements
              </p>
              <ul className="list-inside list-disc text-xs text-muted-foreground">
                {detailOpp.applicationRequirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            <Link
              to="/student/opportunities/$opportunityId"
              params={{ opportunityId: detailOpp.id }}
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
              onClick={() => setDetailId(null)}
            >
              View opportunity
            </Link>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={withdrawId != null}
        onClose={() => setWithdrawId(null)}
        title="Withdraw application"
        message="Remove this application from your local tracking? In production this would also notify the employer."
        confirmLabel="Withdraw"
        danger
        onConfirm={() => {
          if (withdrawId) withdrawApplication(withdrawId);
          toast.info("Application withdrawn (demo).");
        }}
      />
    </div>
  );
}
