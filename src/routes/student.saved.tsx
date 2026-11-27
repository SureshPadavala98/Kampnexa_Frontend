import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bookmark, Store, BriefcaseBusiness, BookmarkCheck, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { EmptyState } from "@/components/EmptyState";
import { Card } from "@/components/ui/kampnexa-badge";
import {
  backendProductToListing,
  getSavedProducts,
  listingById,
  toggleSaveListing,
} from "@/services/marketplaceService";
import {
  opportunityById,
  toggleSaveOpportunity,
  getSavedOpportunities,
} from "@/services/opportunityService";
import { backendOpportunityToFrontend } from "@/types/opportunity";
import type { Listing, Opportunity } from "@/data/types";
import { useKampnexa } from "@/hooks/useKampnexa";
import { setState } from "@/services/store";

export const Route = createFileRoute("/student/saved")({
  head: () => ({
    meta: [
      { title: "Saved items — Kampnexa" },
      {
        name: "description",
        content: "Your saved marketplace listings and career opportunities on Kampnexa.",
      },
      { property: "og:title", content: "Saved items — Kampnexa" },
      {
        property: "og:description",
        content: "Your saved marketplace listings and career opportunities on Kampnexa.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SavedPage,
});

type TabValue = "listings" | "opportunities";

function SavedPage() {
  const state = useKampnexa();
  const [tab, setTab] = useState<TabValue>("listings");
  const [backendSavedListings, setBackendSavedListings] = useState<Listing[]>([]);
  const [backendSavedOpps, setBackendSavedOpps] = useState<Opportunity[]>([]);
  const [listingsLoaded, setListingsLoaded] = useState(false);
  const [oppsLoaded, setOppsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    if (tab === "listings") {
      getSavedProducts()
        .then((res) => {
          if (!active) return;
          const mapped = res.results.map(backendProductToListing);
          setBackendSavedListings(mapped); setListingsLoaded(true); setState({ savedListings: mapped.map((m) => m.id) });
        })
        .catch(() => {
          // Fall back gracefully
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      getSavedOpportunities()
        .then((res) => {
          if (!active) return;
          const mapped = res.results.map(backendOpportunityToFrontend);
          setBackendSavedOpps(mapped); setOppsLoaded(true); setState({ savedOpportunities: mapped.map((m) => m.id) });
        })
        .catch(() => {
          // Fall back gracefully
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [tab]);

  // Combine live backend saved items with local fallback
  const localListings = state.savedListings
    .map(listingById)
    .filter((l): l is Listing => l != null);
  const displayListings =
    listingsLoaded || backendSavedListings.length > 0 ? backendSavedListings : localListings;

  const localOpps = state.savedOpportunities
    .map(opportunityById)
    .filter((o): o is Opportunity => o != null);
  const displayOpportunities =
    oppsLoaded || backendSavedOpps.length > 0 ? backendSavedOpps : localOpps;

  const handleToggleSaveListing = async (id: string) => {
    await toggleSaveListing(id);
    setBackendSavedListings((prev) => prev.filter((item) => item.id !== id));
    toast.info("Removed from saved.");
  };

  const handleToggleSaveOpportunity = async (id: string) => {
    await toggleSaveOpportunity(id);
    setBackendSavedOpps((prev) => prev.filter((item) => item.id !== id));
    toast.info("Removed from saved.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved items"
        description="Everything you bookmarked — products to check later and opportunities to apply to."
      />

      <Tabs
        items={[
          { value: "listings", label: "Products", count: displayListings.length },
          { value: "opportunities", label: "Opportunities", count: displayOpportunities.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="mt-2 text-sm">Loading your saved items...</p>
        </div>
      ) : tab === "listings" ? (
        displayListings.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No saved products"
            description="Tap the heart on any marketplace listing to keep it here for later."
            actionLabel="Browse marketplace"
            actionTo="/student/marketplace"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {displayListings.map((l) => (
              <div key={l.id} className="relative">
                <ListingCard
                  listing={l}
                  saved
                  onToggleSave={() => handleToggleSaveListing(l.id)}
                />
              </div>
            ))}
          </div>
        )
      ) : displayOpportunities.length === 0 ? (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No saved opportunities"
          description="Save internships and jobs to compare them before applying."
          actionLabel="Browse opportunities"
          actionTo="/student/opportunities"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {displayOpportunities.map((o) => (
            <div key={o.id} className="relative">
              <OpportunityCard
                opportunity={o}
                saved
                onToggleSave={() => handleToggleSaveOpportunity(o.id)}
              />
            </div>
          ))}
        </div>
      )}

      <Card className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
        <BookmarkCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span>
          Saved items are synchronized with your Kampnexa account across devices. Want career recommendations?{" "}
          <Link to="/student/opportunities" className="font-medium text-primary hover:underline">
            Explore active opportunities
          </Link>
          .
        </span>
      </Card>
    </div>
  );
}

export { Bookmark };
