import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Store, BriefcaseBusiness, BookmarkCheck, Loader2, PackageOpen } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { MyListingsGrid } from "@/components/MyListingsGrid";
import { EmptyState } from "@/components/EmptyState";
import { Card } from "@/components/ui/kampnexa-badge";
import { getSavedProducts, getMyProducts, toggleSaveProduct } from "@/services/marketplaceService";
import { toggleSaveOpportunity, getSavedOpportunities } from "@/services/opportunityService";
import type { Listing, Opportunity } from "@/data/types";
import { errorMessage } from "@/lib/apiClient";
import { setState } from "@/services/store";

type TabValue = "listings" | "opportunities" | "mine";

export const Route = createFileRoute("/student/saved")({
  validateSearch: (search: Record<string, unknown>): { tab?: TabValue } => ({
    tab:
      search.tab === "opportunities" || search.tab === "mine" || search.tab === "listings"
        ? search.tab
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Saved items — Kampnexa" },
      {
        name: "description",
        content:
          "Your saved marketplace listings, opportunities and your own listings on Kampnexa.",
      },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const search = Route.useSearch();
  const [tab, setTab] = useState<TabValue>(search.tab ?? "listings");
  const [savedListings, setSavedListings] = useState<Listing[] | null>(null);
  const [savedOpps, setSavedOpps] = useState<Opportunity[] | null>(null);
  const [myListings, setMyListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    Promise.all([getSavedProducts(), getSavedOpportunities(), getMyProducts()])
      .then(([products, opps, mine]) => {
        if (!active) return;
        setSavedListings(products.items);
        setSavedOpps(opps);
        setMyListings(mine.items);
        setState({
          savedListings: products.items.map((l) => l.id),
          savedOpportunities: opps.map((o) => o.id),
        });
      })
      .catch((err) => active && setError(errorMessage(err, "Couldn't load your saved items.")));
    return () => {
      active = false;
    };
  }, []);

  const unsaveListing = async (id: string) => {
    try {
      await toggleSaveProduct(id);
      setSavedListings((prev) => prev?.filter((item) => item.id !== id) ?? prev);
      toast.info("Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const unsaveOpportunity = async (id: string) => {
    try {
      await toggleSaveOpportunity(id);
      setSavedOpps((prev) => prev?.filter((item) => item.id !== id) ?? prev);
      toast.info("Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const loading = savedListings === null && !error;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved & my listings"
        description="Products and opportunities you bookmarked, plus everything you're selling."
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
          { value: "listings", label: "Saved products", count: savedListings?.length },
          { value: "opportunities", label: "Saved opportunities", count: savedOpps?.length },
          { value: "mine", label: "My listings", count: myListings?.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {error ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
          {error}
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="mt-2 text-sm">Loading…</p>
        </div>
      ) : tab === "listings" ? (
        !savedListings?.length ? (
          <EmptyState
            icon={Store}
            title="No saved products"
            description="Tap the heart on any marketplace listing to keep it here for later."
            actionLabel="Browse marketplace"
            actionTo="/student/marketplace"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedListings.map((l) => (
              <ListingCard key={l.id} listing={l} saved onToggleSave={() => unsaveListing(l.id)} />
            ))}
          </div>
        )
      ) : tab === "opportunities" ? (
        !savedOpps?.length ? (
          <EmptyState
            icon={BriefcaseBusiness}
            title="No saved opportunities"
            description="Save internships and jobs to compare them before applying."
            actionLabel="Browse opportunities"
            actionTo="/student/opportunities"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {savedOpps.map((o) => (
              <OpportunityCard
                key={o.id}
                opportunity={o}
                saved
                applied={o.hasApplied}
                onToggleSave={() => unsaveOpportunity(o.id)}
              />
            ))}
          </div>
        )
      ) : !myListings?.length ? (
        <EmptyState
          icon={PackageOpen}
          title="You haven't listed anything yet"
          description="Sell books, gadgets and hostel essentials to students on your campus."
          actionLabel="Sell an item"
          actionTo="/student/sell"
        />
      ) : (
        <MyListingsGrid
          listings={myListings}
          onUpdated={(updated) =>
            setMyListings((prev) => prev?.map((x) => (x.id === updated.id ? updated : x)) ?? prev)
          }
        />
      )}

      <Card className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
        <BookmarkCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span>
          Saved items are stored in your Kampnexa account, so they follow you across devices. To
          mark one of your listings as sold or reserved, open it and change its status.
        </span>
      </Card>
    </div>
  );
}
