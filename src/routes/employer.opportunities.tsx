import { createFileRoute, Link, Outlet, useChildMatches } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, Loader2, PlusCircle, Users } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { OpportunityStatusBadge } from "@/components/StatusBadges";
import { EmptyState } from "@/components/EmptyState";
import { getEmployerOpportunities, type EmployerOpportunity } from "@/services/employerService";
import { opportunityTypeLabel } from "@/data/types";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/apiClient";
import { formatDate } from "@/utils/format";

export const Route = createFileRoute("/employer/opportunities")({
  head: () => ({ meta: [{ title: "Your opportunities — Kampnexa" }] }),
  component: OpportunitiesRoute,
});

function OpportunitiesRoute() {
  const children = useChildMatches();
  return children.length > 0 ? <Outlet /> : <EmployerOpportunitiesPage />;
}

type StatusTab = "all" | "active" | "draft" | "closed";

function EmployerOpportunitiesPage() {
  const [tab, setTab] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search.trim(), 350);
  const [items, setItems] = useState<EmployerOpportunity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setItems(null);
    setError(null);
    getEmployerOpportunities({ status: tab, search: debounced })
      .then((res) => active && setItems(res.results))
      .catch((err) => active && setError(errorMessage(err, "Couldn't load opportunities.")));
    return () => {
      active = false;
    };
  }, [tab, debounced]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your opportunities"
        description="Everything you've posted, with applicant counts."
        action={
          <Link
            to="/employer/opportunities/new"
            className="gradient-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            <PlusCircle className="h-4 w-4" aria-hidden /> Post new
          </Link>
        }
      />

      <Tabs
        items={[
          { value: "all" as StatusTab, label: "All" },
          { value: "active" as StatusTab, label: "Active" },
          { value: "draft" as StatusTab, label: "Drafts" },
          { value: "closed" as StatusTab, label: "Closed" },
        ]}
        value={tab}
        onChange={setTab}
      />

      <SearchBar
        placeholder="Search by title or location…"
        ariaLabel="Search opportunities"
        value={search}
        onChange={setSearch}
        className="max-w-md"
      />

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
          icon={BriefcaseBusiness}
          title={tab === "all" && !debounced ? "Nothing posted yet" : "No matches"}
          description={
            tab === "all" && !debounced
              ? "Post an internship, job or hackathon to start receiving applications."
              : "Try another tab or search."
          }
          actionLabel={tab === "all" && !debounced ? "Post an opportunity" : undefined}
          actionTo={tab === "all" && !debounced ? "/employer/opportunities/new" : undefined}
        />
      ) : (
        <div className="space-y-3">
          {items.map((o) => (
            <Link
              key={o.id}
              to="/employer/opportunities/$opportunityId"
              params={{ opportunityId: o.id }}
              className="block"
            >
              <Card className="flex flex-wrap items-center gap-4 p-4 transition-shadow hover:shadow-card">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{o.title}</p>
                    <OpportunityStatusBadge opportunity={o} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {opportunityTypeLabel(o.type)} · {o.work_mode}
                    {o.location ? ` · ${o.location}` : ""} · posted {formatDate(o.posted_at)}
                    {o.deadline ? ` · closes ${formatDate(o.deadline)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-muted-foreground" aria-hidden />
                  <span className="font-semibold text-foreground">{o.applications_count}</span>
                  <span className="text-muted-foreground">applicants</span>
                  {o.new_applications_count > 0 ? (
                    <Badge tone="primary">{o.new_applications_count} new</Badge>
                  ) : null}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
