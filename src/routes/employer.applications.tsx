import { createFileRoute, Outlet, useChildMatches, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, Users } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { Select } from "@/components/ui/kampnexa-input";
import { EmptyState } from "@/components/EmptyState";
import { ApplicantRow } from "@/components/ApplicantRow";
import {
  getEmployerApplications,
  getEmployerOpportunities,
  type EmployerApplication,
  type EmployerOpportunity,
} from "@/services/employerService";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/data/types";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/apiClient";

type StatusTab = ApplicationStatus | "all";

const STATUS_VALUES = APPLICATION_STATUSES.map((s) => s.value as string);

export const Route = createFileRoute("/employer/applications")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { status?: StatusTab; opportunity?: string } => ({
    status:
      typeof search.status === "string" && STATUS_VALUES.includes(search.status)
        ? (search.status as ApplicationStatus)
        : undefined,
    opportunity:
      typeof search.opportunity === "string" && search.opportunity ? search.opportunity : undefined,
  }),
  head: () => ({ meta: [{ title: "Applicants — Kampnexa for Employers" }] }),
  component: ApplicationsRoute,
});

function ApplicationsRoute() {
  const children = useChildMatches();
  return children.length > 0 ? <Outlet /> : <EmployerApplicationsPage />;
}

function EmployerApplicationsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const tab: StatusTab = search.status ?? "all";
  const opportunity = search.opportunity ?? "";
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query.trim(), 350);
  const [items, setItems] = useState<EmployerApplication[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [opportunities, setOpportunities] = useState<EmployerOpportunity[]>([]);

  useEffect(() => {
    getEmployerOpportunities()
      .then((res) => setOpportunities(res.results))
      .catch(() => null);
  }, []);

  useEffect(() => {
    let active = true;
    setItems(null);
    setError(null);
    getEmployerApplications({
      status: tab,
      opportunity: opportunity || undefined,
      search: debounced,
    })
      .then((res) => {
        if (!active) return;
        setItems(res.results);
        setTotal(res.count);
      })
      .catch((err) => active && setError(errorMessage(err, "Couldn't load applicants.")));
    return () => {
      active = false;
    };
  }, [tab, opportunity, debounced]);

  const setFilters = (next: { status?: StatusTab; opportunity?: string }) => {
    const status = next.status ?? tab;
    const opp = next.opportunity ?? opportunity;
    navigate({
      to: "/employer/applications",
      search: { status: status === "all" ? undefined : status, opportunity: opp || undefined },
      replace: true,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applicants"
        description="Review applications and move candidates through your pipeline."
      />

      <Tabs
        items={[
          { value: "all" as StatusTab, label: "All" },
          ...APPLICATION_STATUSES.map((s) => ({ value: s.value as StatusTab, label: s.label })),
        ]}
        value={tab}
        onChange={(value) => setFilters({ status: value })}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchBar
          placeholder="Search by name, email, college or role…"
          ariaLabel="Search applicants"
          value={query}
          onChange={setQuery}
          className="flex-1"
        />
        <Select
          aria-label="Filter by opportunity"
          value={opportunity}
          onChange={(e) => setFilters({ opportunity: e.target.value })}
          className="sm:w-72"
        >
          <option value="">All opportunities</option>
          {opportunities.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
            </option>
          ))}
        </Select>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
          {error}
        </div>
      ) : items === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applicants here"
          description={
            tab === "all" && !opportunity && !debounced
              ? "When students apply to your opportunities, they show up here."
              : "Try another status, opportunity or search."
          }
        />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {total} applicant{total === 1 ? "" : "s"}
            {total > items.length ? ` (showing ${items.length})` : ""}
          </p>
          {items.map((a) => (
            <ApplicantRow key={a.id} application={a} showOpportunity={!opportunity} />
          ))}
        </div>
      )}
    </div>
  );
}
