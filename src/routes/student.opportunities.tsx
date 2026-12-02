import { createFileRoute, useChildMatches, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SlidersHorizontal, X, BriefcaseBusiness, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { OpportunityCard } from "@/components/OpportunityCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Select } from "@/components/ui/kampnexa-input";
import { CardSkeletonGrid } from "@/components/ui/kampnexa-skeleton";
import { OPPORTUNITY_TYPES, type Opportunity, type WorkMode } from "@/data/types";
import { getOpportunities, toggleSaveOpportunity } from "@/services/opportunityService";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/apiClient";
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

const WORK_MODES: { value: WorkMode; label: string }[] = [
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
];

interface Filters {
  search: string;
  type: string;
  workModes: WorkMode[];
  location: string;
  verifiedOnly: boolean;
  sort: "newest" | "newest-deadline";
}

const INITIAL: Filters = {
  search: "",
  type: "all",
  workModes: [],
  location: "",
  verifiedOnly: false,
  sort: "newest",
};

const PAGE_SIZE = 10;

function OpportunitiesPage() {
  const [filters, setFilters] = useState<Filters>(INITIAL);
  const debouncedSearch = useDebouncedValue(filters.search.trim(), 350);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [items, setItems] = useState<Opportunity[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;
    const isFirstPage = page === 1;

    if (isFirstPage) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    setLoadError(null);
    getOpportunities({
      search: debouncedSearch || undefined,
      type: filters.type !== "all" ? filters.type : undefined,
      work_mode: filters.workModes.length ? filters.workModes.join(",") : undefined,
      location: filters.location || undefined,
      verified_only: filters.verifiedOnly || undefined,
      sort: filters.sort,
      page,
      page_size: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return;
        setItems((prev) => (isFirstPage ? res.items : [...prev, ...res.items]));
        setTotal(res.total);
      })
      .catch((err) => {
        if (!active) return;
        if (isFirstPage) setItems([]);
        setLoadError(errorMessage(err, "Couldn't load opportunities."));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setLoadingMore(false);
        }
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    debouncedSearch,
    filters.type,
    filters.workModes,
    filters.location,
    filters.verifiedOnly,
    filters.sort,
    page,
    reloadKey,
  ]);

  const activeFilterCount =
    (filters.type !== "all" ? 1 : 0) +
    filters.workModes.length +
    (filters.location ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const toggleWorkMode = (wm: WorkMode) => {
    setFilters((f) => ({
      ...f,
      workModes: f.workModes.includes(wm)
        ? f.workModes.filter((m) => m !== wm)
        : [...f.workModes, wm],
    }));
    setPage(1);
  };

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Opportunity Type</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilter("type", "all")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              filters.type === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent",
            )}
          >
            All
          </button>
          {OPPORTUNITY_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setFilter("type", t.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filters.type === t.value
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
        <p className="mb-2 text-sm font-semibold text-foreground">Work Mode</p>
        <div className="flex flex-wrap gap-1.5">
          {WORK_MODES.map((wm) => (
            <button
              key={wm.value}
              onClick={() => toggleWorkMode(wm.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filters.workModes.includes(wm.value)
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-accent",
              )}
            >
              {wm.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={filters.verifiedOnly}
            onChange={(e) => setFilter("verifiedOnly", e.target.checked)}
            className="h-4 w-4 rounded accent-primary"
          />
          Verified employers only
        </label>
      </div>

      {activeFilterCount > 0 ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setFilters(INITIAL);
            setPage(1);
          }}
        >
          <X className="h-4 w-4" aria-hidden /> Clear all filters ({activeFilterCount})
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opportunities"
        description="Internships, fresher roles, hackathons, and scholarships curated for college students."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          className="flex-1"
          placeholder="Search by role, company, skill or city…"
          ariaLabel="Search opportunities"
          value={filters.search}
          onChange={(v) => setFilter("search", v)}
        />
        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort opportunities"
            value={filters.sort}
            onChange={(e) => setFilter("sort", e.target.value as Filters["sort"])}
            className="w-48"
          >
            <option value="newest">Newest first</option>
            <option value="newest-deadline">Deadline: nearest first</option>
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
          aria-label="Filters"
        >
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft lg:sticky lg:top-6">
            {filterPanel}
          </div>
        </aside>

        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">
            {loading
              ? "Searching active opportunities..."
              : `${total} opportunit${total === 1 ? "y" : "ies"} found`}
          </p>

          {loading ? (
            <CardSkeletonGrid count={4} />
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
          ) : items.length === 0 ? (
            <EmptyState
              icon={BriefcaseBusiness}
              title="No opportunities found"
              description="Try adjusting your search keywords or clearing some filters to see more results."
              actionLabel={activeFilterCount || filters.search ? "Clear filters" : undefined}
              onAction={
                activeFilterCount || filters.search
                  ? () => {
                      setFilters(INITIAL);
                      setPage(1);
                    }
                  : undefined
              }
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {items.map((o) => (
                  <OpportunityCard
                    key={o.id}
                    opportunity={o}
                    saved={o.isSaved}
                    applied={o.hasApplied}
                    onToggleSave={async () => {
                      try {
                        const isSaved = await toggleSaveOpportunity(o.id);
                        setItems((prev) =>
                          prev.map((x) => (x.id === o.id ? { ...x, isSaved } : x)),
                        );
                        toast.success(isSaved ? "Saved to your list." : "Removed from saved.");
                      } catch (err) {
                        toast.error(errorMessage(err));
                      }
                    }}
                  />
                ))}
              </div>

              {items.length < total ? (
                <div className="text-center pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Loading more...
                      </span>
                    ) : (
                      `Load more opportunities (${total - items.length} remaining)`
                    )}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
