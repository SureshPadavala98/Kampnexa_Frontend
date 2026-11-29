import { createFileRoute, Link, useChildMatches, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SlidersHorizontal, X, Store, Loader2, Package, Pencil } from "lucide-react";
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
import { EditListingModal } from "@/components/EditListingModal";
import {
  LISTING_CATEGORIES,
  CONDITIONS,
  type Listing,
  type ListingCategory,
  type ProductCondition,
} from "@/data/types";
import {
  backendProductToListing,
  getCategories,
  getProducts,
  getMyProducts,
  toggleSaveListing,
  queryListings,
} from "@/services/marketplaceService";
import { getColleges } from "@/services/collegeService";
import type { BackendCategory } from "@/types/marketplace";
import { toBackendCondition } from "@/types/marketplace";
import type { College } from "@/types/student";
import { useKampnexa } from "@/hooks/useKampnexa";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/marketplace")({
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
  const state = useKampnexa();
  const [filters, setFilters] = useState<Filters>(INITIAL);
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<BackendCategory[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);

  const [items, setItems] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"all" | "my">(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      if (p.get("view") === "my") return "my";
    }
    return "all";
  });
  const [myItems, setMyItems] = useState<Listing[]>([]);
  const [myTotal, setMyTotal] = useState(0);
  const [myLoading, setMyLoading] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);

  const fetchMyProducts = () => {
    setMyLoading(true);
    getMyProducts()
      .then((res) => {
        const mapped = res.results.map(backendProductToListing);
        setMyItems(mapped);
        setMyTotal(res.count);
      })
      .catch(() => {})
      .finally(() => {
        setMyLoading(false);
      });
  };

  useEffect(() => {
    fetchMyProducts();
  }, []);

  const handleTabChange = (newTab: "all" | "my") => {
    setActiveTab(newTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (newTab === "my") {
        url.searchParams.set("view", "my");
        fetchMyProducts();
      } else {
        url.searchParams.delete("view");
      }
      window.history.replaceState({}, "", url.toString());
    }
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

    const conditionParam =
      filters.conditions.length === 1 ? toBackendCondition(filters.conditions[0]) : undefined;

    getProducts({
      search: filters.search.trim() || undefined,
      category: filters.category !== "all" ? filters.category : undefined,
      college_id: filters.collegeId !== "all" ? filters.collegeId : undefined,
      min_price: filters.minPrice ? Number(filters.minPrice) : undefined,
      max_price: filters.maxPrice ? Number(filters.maxPrice) : undefined,
      condition: conditionParam,
      page,
      page_size: PAGE_SIZE,
    })
      .then((res) => {
        if (!active) return;
        const mapped = res.results.map(backendProductToListing);

        // Client-side sort if requested
        if (filters.sort === "price-asc") {
          mapped.sort((a, b) => a.price - b.price);
        } else if (filters.sort === "price-desc") {
          mapped.sort((a, b) => b.price - a.price);
        }

        setItems((prev) => (isFirstPage ? mapped : [...prev, ...mapped]));
        setTotal(res.count);
      })
      .catch(() => {
        // Fallback to local prototype listings if network is offline
        if (!active) return;
        const fallback = queryListings({
          search: filters.search || undefined,
          category: (filters.category !== "all" ? filters.category : "all") as ListingCategory,
          collegeId: filters.collegeId,
          minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
          maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
          conditions: filters.conditions.length ? filters.conditions : undefined,
          sort: filters.sort,
          page: 1,
          pageSize: page * PAGE_SIZE,
        });
        setItems(fallback.items);
        setTotal(fallback.total);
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
  }, [filters, page]);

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
          {categories.length > 0
            ? categories.map((c) => (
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
              ))
            : LISTING_CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setFilter("category", c.value)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    filters.category === c.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-accent",
                  )}
                >
                  {c.label}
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
            onChange={(e) => setFilter("minPrice", e.target.value)}
          />
        </Field>
        <Field label="Max price (₹)" htmlFor="f-max">
          <Input
            id="f-max"
            inputMode="numeric"
            placeholder="50000"
            value={filters.maxPrice}
            onChange={(e) => setFilter("maxPrice", e.target.value)}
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

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          items={[
            { value: "all", label: "All Campus Listings", count: total },
            { value: "my", label: "My Listings", count: myTotal },
          ]}
        />
        {activeTab === "my" && (
          <Link
            to="/student/sell"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary/10 px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            + Sell another item
          </Link>
        )}
      </div>

      {activeTab === "my" ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {myLoading ? "Loading your listings..." : `${myTotal} product${myTotal === 1 ? "" : "s"} listed by you`}
            </p>
          </div>

          {myLoading ? (
            <CardSkeletonGrid count={3} />
          ) : myItems.length === 0 ? (
            <EmptyState
              icon={Store}
              title="You haven't listed any items yet"
              description="Declutter your room and earn cash by selling your books, gadgets, or hostel essentials to students on campus."
              actionLabel="+ Sell an item"
              onAction={() => navigate({ to: "/student/sell" })}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {myItems.map((l) => (
                <div key={l.id} className="relative group">
                  <ListingCard
                    listing={l}
                    saved={state.savedListings.includes(l.id)}
                    onToggleSave={async () => {
                      const isSaved = await toggleSaveListing(l.id);
                      toast.success(isSaved ? "Saved to your list." : "Removed from saved.");
                    }}
                  />
                  <div className="mt-1.5 flex items-center justify-between px-1">
                    <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                      Your Listing
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingListing(l)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <Link
                        to={`/student/marketplace/${l.id}`}
                        className="text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        View &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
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
                {loading ? "Searching campus listings..." : `${total} listing${total === 1 ? "" : "s"} found`}
              </p>

              {loading ? (
                <CardSkeletonGrid count={6} />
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
                        saved={state.savedListings.includes(l.id)}
                        onToggleSave={async () => {
                          const isSaved = await toggleSaveListing(l.id);
                          toast.success(isSaved ? "Saved to your list." : "Removed from saved.");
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

      {editingListing && (
        <EditListingModal
          open={!!editingListing}
          onClose={() => setEditingListing(null)}
          listingId={editingListing.id}
          initialData={{
            title: editingListing.title,
            price: editingListing.price,
            condition: editingListing.condition,
            description: editingListing.description || "",
            negotiable: editingListing.negotiable,
            categorySlug: editingListing.category,
            imageUrl: editingListing.images?.[0] || null,
          }}
          onSuccess={(updated) => {
            const mapped = backendProductToListing(updated);
            setMyItems((prev) => prev.map((item) => (item.id === mapped.id ? mapped : item)));
            setItems((prev) => prev.map((item) => (item.id === mapped.id ? mapped : item)));
          }}
        />
      )}
    </div>
  );
}
