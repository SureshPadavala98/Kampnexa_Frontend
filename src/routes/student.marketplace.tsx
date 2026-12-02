import {
  createFileRoute,
  Link,
  useChildMatches,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SlidersHorizontal, X, Store, Loader2, PackageOpen } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageContainer";
import { SearchBar } from "@/components/SearchBar";
import { ListingCard } from "@/components/ListingCard";
import { EmptyState } from "@/components/EmptyState";
import { CardSkeletonGrid } from "@/components/ui/kampnexa-skeleton";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import { SafetyNotice } from "@/components/StatusBadges";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { MyListingsGrid } from "@/components/MyListingsGrid";
import { CONDITIONS, type Listing, type ProductCondition } from "@/data/types";
import {
  getCategories,
  getMyProducts,
  getProducts,
  toggleSaveProduct,
} from "@/services/marketplaceService";
import { getColleges } from "@/services/collegeService";
import type { BackendCategory } from "@/types/marketplace";
import type { College } from "@/types/student";
import { useKampnexa } from "@/hooks/useKampnexa";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

type View = "all" | "my";

export const Route = createFileRoute("/student/marketplace")({
  validateSearch: (search: Record<string, unknown>): { view?: "my" } => ({
    view: search.view === "my" ? "my" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Campus Marketplace — Kampnexa" },
      {
        name: "description",
        content:
          "Browse second-hand books, laptops, cycles and hostel essentials from verified students across multiple colleges.",
      },
      { property: "og:title", content: "Campus Marketplace — Kampnexa" },
      {
        property: "og:description",
        content: "Buy and sell second-hand products with students across Indian colleges.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MarketplaceRouteComponent,
});

type Sort = "newest" | "price-asc" | "price-desc";

interface Filters {
  search: string;
  category: string;
  collegeId: string;
  minPrice: string;
  maxPrice: string;
  conditions: ProductCondition[];
  sort: Sort;
}

const INITIAL: Filters = {
  search: "",
  category: "all",
  collegeId: "all",
  minPrice: "",
  maxPrice: "",
  conditions: [],
  sort: "newest",
};

const PAGE_SIZE = 9;

function MarketplaceRouteComponent() {
  const childMatches = useChildMatches();
  if (childMatches.length > 0) {
    return <Outlet />;
  }
  return <MarketplacePage />;
}

function MarketplacePage() {
  const { view: viewParam } = Route.useSearch();
  const view: View = viewParam === "my" ? "my" : "all";
  const navigate = useNavigate({ from: "/student/marketplace" });
  const setView = (next: View) =>
    navigate({ search: next === "my" ? { view: "my" } : {}, replace: true });

  const state = useKampnexa();
  const [filters, setFilters] = useState<Filters>(() => ({
    ...INITIAL,
    collegeId: state.collegeId ?? "all",
  }));
  const debouncedSearch = useDebouncedValue(filters.search.trim(), 350);
  const debouncedMin = useDebouncedValue(filters.minPrice, 400);
  const debouncedMax = useDebouncedValue(filters.maxPrice, 400);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<BackendCategory[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);

  const [items, setItems] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [myItems, setMyItems] = useState<Listing[] | null>(null);
  const [myTotal, setMyTotal] = useState<number | undefined>(undefined);
  const [myError, setMyError] = useState<string | null>(null);
  const [myReloadKey, setMyReloadKey] = useState(0);

  // Own listings: loaded up front for the tab count, refreshed when the tab is opened.
  useEffect(() => {
    let active = true;
    setMyError(null);
    getMyProducts()
      .then((res) => {
        if (!active) return;
        setMyItems(res.items);
        setMyTotal(res.total);
      })
      .catch((err) => active && setMyError(errorMessage(err, "Couldn't load your listings.")));
    return () => {
      active = false;
    };
  }, [view, myReloadKey]);

  const onListingUpdated = (updated: Listing) => {
    const swap = (list: Listing[]) => list.map((x) => (x.id === updated.id ? updated : x));
    setMyItems((prev) => (prev ? swap(prev) : prev));
    setItems(swap);
  };

  // 1. Initial metadata loading (categories and colleges)
  useEffect(() => {
    let active = true;
    Promise.all([getCategories().catch(() => []), getColleges().catch(() => [])]).then(
      ([cats, cols]) => {
        if (!active) return;
        if (cats && cats.length > 0) setCategories(cats);
        if (cols && cols.length > 0) setColleges(cols);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  // 2. Fetch products whenever filters or page change
  useEffect(() => {
    let active = true;
    const isFirstPage = page === 1;

    if (isFirstPage) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    setLoadError(null);
    getProducts({
      search: debouncedSearch || undefined,
      category: filters.category,
      collegeId: filters.collegeId,
      minPrice: debouncedMin ? Number(debouncedMin) : undefined,
      maxPrice: debouncedMax ? Number(debouncedMax) : undefined,
      conditions: filters.conditions,
      sort: filters.sort,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return;
        setItems((prev) => (isFirstPage ? res.items : [...prev, ...res.items]));
        setTotal(res.total);
      })
      .catch((err) => {
        if (!active) return;
        if (isFirstPage) setItems([]);
        setLoadError(errorMessage(err, "Couldn't load listings."));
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
  }, [
    debouncedSearch,
    debouncedMin,
    debouncedMax,
    filters.category,
    filters.collegeId,
    filters.conditions,
    filters.sort,
    page,
    reloadKey,
  ]);

  const activeFilterCount =
    (filters.category !== "all" ? 1 : 0) +
    (filters.collegeId !== "all" ? 1 : 0) +
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    filters.conditions.length;

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const toggleCondition = (c: ProductCondition) => {
    setFilters((f) => ({
      ...f,
      conditions: f.conditions.includes(c)
        ? f.conditions.filter((x) => x !== c)
        : [...f.conditions, c],
    }));
    setPage(1);
  };

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Category</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilter("category", "all")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              filters.category === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-accent",
            )}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilter("category", c.slug)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filters.category === c.slug
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-accent",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <Field label="College" htmlFor="f-college">
        <Select
          id="f-college"
          value={filters.collegeId}
          onChange={(e) => setFilter("collegeId", e.target.value)}
        >
          <option value="all">All campuses</option>
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.city})
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Min price (₹)" htmlFor="f-min">
          <Input
            id="f-min"
            inputMode="numeric"
            placeholder="0"
            value={filters.minPrice}
            onChange={(e) => setFilter("minPrice", e.target.value.replace(/\D/g, ""))}
          />
        </Field>
        <Field label="Max price (₹)" htmlFor="f-max">
          <Input
            id="f-max"
            inputMode="numeric"
            placeholder="50000"
            value={filters.maxPrice}
            onChange={(e) => setFilter("maxPrice", e.target.value.replace(/\D/g, ""))}
          />
        </Field>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Condition</p>
        <div className="flex flex-wrap gap-1.5">
          {CONDITIONS.map((c) => (
            <button
              key={c.value}
              onClick={() => toggleCondition(c.value)}
              aria-pressed={filters.conditions.includes(c.value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filters.conditions.includes(c.value)
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-accent",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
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
        title="Campus Marketplace"
        description="Second-hand products from verified students across Indian colleges. Meet on campus, pay after inspection."
        action={
          <Link
            to="/student/sell"
            className="gradient-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            + Sell an item
          </Link>
        }
      />

      <Tabs
        items={[
          { value: "all", label: "All campus listings" },
          { value: "my", label: "My listings", count: myTotal },
        ]}
        value={view}
        onChange={setView}
      />

      {view === "my" ? (
        myError ? (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
            {myError}{" "}
            <button
              className="font-semibold underline"
              onClick={() => setMyReloadKey((k) => k + 1)}
            >
              Try again
            </button>
          </div>
        ) : myItems === null ? (
          <CardSkeletonGrid count={3} />
        ) : myItems.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            title="You haven't listed anything yet"
            description="Sell books, gadgets and hostel essentials to students on your campus."
            actionLabel="Sell an item"
            actionTo="/student/sell"
          />
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {myItems.length} listing{myItems.length === 1 ? "" : "s"} posted by you. Open one to
              mark it reserved or sold.
            </p>
            <MyListingsGrid
              listings={myItems}
              onUpdated={onListingUpdated}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            />
          </div>
        )
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              className="flex-1"
              placeholder="Search by title, keyword or item…"
              ariaLabel="Search marketplace"
              value={filters.search}
              onChange={(v) => setFilter("search", v)}
            />
            <div className="flex items-center gap-2">
              <Select
                aria-label="Sort listings"
                value={filters.sort}
                onChange={(e) => setFilter("sort", e.target.value as Sort)}
                className="w-44"
              >
                <option value="newest">Newest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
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
                  ? "Searching campus listings..."
                  : `${total} listing${total === 1 ? "" : "s"} found`}
              </p>

              {loading ? (
                <CardSkeletonGrid count={6} />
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
                  icon={activeFilterCount || filters.search ? SlidersHorizontal : Store}
                  title="No listings match"
                  description={
                    activeFilterCount || filters.search
                      ? "Try removing a filter or searching with different keywords."
                      : "Nothing has been listed with these filters yet — check back soon."
                  }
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
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((l) => (
                      <ListingCard
                        key={l.id}
                        listing={l}
                        saved={l.isSaved}
                        onToggleSave={async () => {
                          try {
                            const isSaved = await toggleSaveProduct(l.id);
                            setItems((prev) =>
                              prev.map((x) => (x.id === l.id ? { ...x, isSaved } : x)),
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
                          `Load more listings (${total - items.length} remaining)`
                        )}
                      </Button>
                    </div>
                  ) : null}
                </>
              )}

              <SafetyNotice />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
