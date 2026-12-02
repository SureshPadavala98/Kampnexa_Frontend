import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Users,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Clock3,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Card } from "@/components/ui/kampnexa-badge";
import { Skeleton } from "@/components/ui/kampnexa-skeleton";
import { ApplicationStatusBadge } from "@/components/StatusBadges";
import { getEmployerDashboard, type EmployerDashboard } from "@/services/employerService";
import { APPLICATION_STATUSES } from "@/data/types";
import { errorMessage } from "@/lib/apiClient";
import { initialsOf, timeAgo } from "@/utils/format";

export const Route = createFileRoute("/employer/dashboard")({
  head: () => ({ meta: [{ title: "Employer dashboard — Kampnexa" }] }),
  component: EmployerDashboardPage,
});

function EmployerDashboardPage() {
  const [data, setData] = useState<EmployerDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getEmployerDashboard()
      .then((d) => active && setData(d))
      .catch((err) => active && setError(errorMessage(err, "Couldn't load your dashboard.")));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/2" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const { company, opportunities, applications, recent_applications } = data;
  const profileIncomplete = !company.company_description || !company.location || !company.industry;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${company.company_name}`}
        description="Post opportunities, review applicants and keep candidates updated."
        action={
          <Link
            to="/employer/opportunities/new"
            className="gradient-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            <PlusCircle className="h-4 w-4" aria-hidden /> Post an opportunity
          </Link>
        }
      />

      {company.verification_status !== "verified" ? (
        <div
          className={
            company.verification_status === "rejected"
              ? "flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm"
              : "flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm"
          }
        >
          {company.verification_status === "rejected" ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
          ) : (
            <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          )}
          <div className="text-foreground">
            <p className="font-semibold">
              {company.verification_status === "rejected"
                ? "Company verification was not approved"
                : "Company verification pending"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {company.verification_status === "rejected"
                ? "Update your company details and contact support so we can review again."
                : "You can post right away. Your listings show a “Verified employer” badge once our team approves your company."}
              {profileIncomplete ? " A complete company profile speeds this up." : ""}
            </p>
            {profileIncomplete ? (
              <Link
                to="/employer/profile"
                className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
              >
                Complete company profile →
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-success">
          <ShieldCheck className="h-4 w-4" aria-hidden /> Verified employer
        </p>
      )}

      <section aria-label="Overview" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Active opportunities"
          value={opportunities.active}
          to="/employer/opportunities"
          icon={BriefcaseBusiness}
        />
        <Stat
          label="Drafts"
          value={opportunities.draft}
          to="/employer/opportunities"
          icon={BriefcaseBusiness}
        />
        <Stat
          label="Total applicants"
          value={applications.all ?? 0}
          to="/employer/applications"
          icon={Users}
        />
        <Stat
          label="New (unreviewed)"
          value={applications.applied ?? 0}
          to="/employer/applications"
          icon={Users}
        />
      </section>

      <Card className="p-5">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Pipeline</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {APPLICATION_STATUSES.map((s) => (
            <Link
              key={s.value}
              to="/employer/applications"
              search={{ status: s.value }}
              className="rounded-xl bg-secondary/60 p-3 text-center transition-colors hover:bg-secondary"
            >
              <p className="text-2xl font-bold text-foreground">{applications[s.value] ?? 0}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </Link>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent applications</h2>
          <Link
            to="/employer/applications"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            View all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {recent_applications.length === 0 ? (
          <div className="rounded-xl bg-secondary px-4 py-8 text-center text-sm text-muted-foreground">
            {opportunities.total === 0 ? (
              <>
                No opportunities yet.{" "}
                <Link
                  to="/employer/opportunities/new"
                  className="font-semibold text-primary hover:underline"
                >
                  Post your first one
                </Link>
                .
              </>
            ) : (
              "No applications yet. They will appear here as students apply."
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {recent_applications.map((a) => (
              <li key={a.id}>
                <Link
                  to="/employer/applications/$applicationId"
                  params={{ applicationId: a.id }}
                  className="flex items-center gap-3 py-3 hover:bg-secondary/40"
                >
                  <span className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                    {initialsOf(a.applicant.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {a.applicant.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.opportunity.title} · {timeAgo(a.applied_at)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  to,
  icon: Icon,
}: {
  label: string;
  value: number;
  to: string;
  icon: typeof Users;
}) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:border-primary/40 hover:shadow-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
    </Link>
  );
}
