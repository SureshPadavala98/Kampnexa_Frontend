import { createFileRoute, useChildMatches, Outlet } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SlidersHorizontal, X, BriefcaseBusiness } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { OpportunityCard } from "@/components/OpportunityCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { OPPORTUNITY_TYPES, type OpportunityType, type WorkMode } from "@/data/types";
import { queryOpportunities, toggleSaveOpportunity } from "@/services/opportunityService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { useHydrated } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/opportunities")({
  head: () => ({
    meta: [
      { title: "Opportunities — Kampnexa" },
      {
        name: "description",
        content:
          "Internships, fresher jobs, part-time work, hackathons, scholarships and campus ambassador programmes for Indian students.",
      },
      { property: "og:title", content: "Opportunities — Kampnexa" },
      {
        property: "og:description",
        content: "Internships, jobs, hackathons and scholarships curated for students.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: OpportunitiesRouteComponent,
});

function OpportunitiesRouteComponent() {
  const childMatches = useChildMatches();
  if (childMatches.length > 0) {
    return <Outlet />;
  }
  return <OpportunitiesPage />;
}

const ALL_TYPES: (OpportunityType | "all")[] = ["all", ...OPPORTUNITY_TYPES.map((t) => t.value)];
const WORK_MODES: { value: WorkMode; label: string }[] = [
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
];

interface Filters {
  search: string;
  types: (OpportunityType | "all")[];
  workModes: WorkMode[];
  location: string;
  verifiedOnly: boolean;
  sort: "newest" | "newest-deadline";
}

const INITIAL: Filters = {
  search: "",
  types: ["all"],
  workModes: [],
  location: "",
  verifiedOnly: false,
  sort: "newest",
};

function OpportunitiesPage() {
  const hydrated = useHydrated();
  const state = useKampnexa();
  const [filters, setFilters] = useState<Filters>(INITIAL);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const results = useMemo(() => {
    if (!hydrated) return [];
    return queryOpportunities({
      search: filters.search || undefined,
      types: filters.types.includes("all") ? undefined : (filters.types as OpportunityType[]),
      workModes: filters.workModes.length ? filters.workModes : undefined,
      location: filters.location || undefined,
      verifiedOnly: filters.verifiedOnly || undefined,
      sort: filters.sort,
    });
  }, [filters, hydrated]);

  const activeFilterCount =
    (filters.types.length && !filters.types.includes("all") ? 1 : 0) +
    filters.workModes.length +
    (filters.location ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const toggleType = (t: OpportunityType) =>
    setFilters((f) => {
      const hasAll = f.types.includes("all");
      const next = hasAll
        ? [t]
        : f.types.includes(t)
          ? f.types.filter((x) => x !== t)
          : [...f.types, t];
      return { ...f, types: next.length ? (next as (OpportunityType | "all")[]) : ["all"] };
    });

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Opportunity type</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilter("types", ["all"])}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              filters.types.includes("all")
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent",
            )}
          >
            All
          </button>
          {OPPORTUNITY_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => toggleType(t.value)}
              aria-pressed={filters.types.includes(t.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filters.types.includes(t.value)
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-accent",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Work mode</p>
        <div className="flex flex-wrap gap-1.5">
          {WORK_MODES.map((m) => (
            <button
              key={m.value}
              onClick={() =>
                setFilters((f) => ({
                  ...f,
                  workModes: f.workModes.includes(m.value)
                    ? f.workModes.filter((x) => x !== m.value)
                    : [...f.workModes, m.value],
                }))
              }
              aria-pressed={filters.workModes.includes(m.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filters.workModes.includes(m.value)
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-accent",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <Field
        label="Location"
        htmlFor="o-location"
        hint="City name, or leave blank to include remote roles."
      >
        <Input
          id="o-location"
          value={filters.location}
          onChange={(e) => setFilter("location", e.target.value)}
          placeholder="e.g. Hyderabad"
        />
      </Field>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => setFilter("verifiedOnly", e.target.checked)}
          className="h-4 w-4 rounded border-input accent-[var(--primary)]"
        />
        Verified employers only
      </label>

      {activeFilterCount > 0 ? (
        <Button variant="ghost" size="sm" onClick={() => setFilters(INITIAL)}>
          <X className="h-4 w-4" aria-hidden /> Clear all filters ({activeFilterCount})
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opportunities"
        description="Internships, fresher jobs, part-time roles, hackathons, scholarships and ambassador programmes — curated for students."
      />

      <Tabs
        items={ALL_TYPES.map((t) => ({
          value: t as string,
          label: t === "all" ? "All" : (OPPORTUNITY_TYPES.find((x) => x.value === t)?.label ?? t),
        }))}
        value={filters.types.includes("all") ? "all" : (filters.types[0] as string)}
        onChange={(v) => setFilter("types", [v as OpportunityType | "all"])}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          className="flex-1"
          placeholder="Search by role, company or skill…"
          ariaLabel="Search opportunities"
          value={filters.search}
          onChange={(v) => setFilter("search", v)}
        />
        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort opportunities"
            value={filters.sort}
            onChange={(e) => setFilter("sort", e.target.value as Filters["sort"])}
            className="w-52"
          >
            <option value="newest">Newest first</option>
            <option value="newest-deadline">Deadline soonest</option>
          </Select>
          <Button
            variant="outline"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen((o) => !o)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside
          className={cn("lg:block", mobileFiltersOpen ? "block" : "hidden")}
          aria-label="Opportunity filters"
        >
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft lg:sticky lg:top-6">
            {filterPanel}
          </div>
        </aside>

        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">
            {hydrated
              ? `${results.length} opportunit${results.length === 1 ? "y" : "ies"} found`
              : "Loading opportunities…"}
          </p>
          {!hydrated ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-56 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={BriefcaseBusiness}
              title="No opportunities match"
              description="Try removing a filter, or search with different keywords or skills."
              actionLabel={activeFilterCount || filters.search ? "Clear filters" : undefined}
              onAction={activeFilterCount || filters.search ? () => setFilters(INITIAL) : undefined}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((o) => (
                <OpportunityCard
                  key={o.id}
                  opportunity={o}
                  saved={state.savedOpportunities.includes(o.id)}
                  applied={state.applications.some((a) => a.opportunityId === o.id)}
                  onToggleSave={() => {
                    const saved = toggleSaveOpportunity(o.id);
                    toast.success(saved ? "Saved opportunity." : "Removed from saved.");
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
