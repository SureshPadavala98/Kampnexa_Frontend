import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Bookmark, Store, BriefcaseBusiness, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Tabs } from "@/components/ui/kampnexa-tabs";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { EmptyState } from "@/components/EmptyState";
import { Card } from "@/components/ui/kampnexa-badge";
import { listingById, toggleSaveListing } from "@/services/marketplaceService";
import { opportunityById, toggleSaveOpportunity } from "@/services/opportunityService";
import { useKampnexa } from "@/hooks/useKampnexa";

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

  const listings = state.savedListings.map(listingById).filter((l) => l != null);
  const opportunities = state.savedOpportunities.map(opportunityById).filter((o) => o != null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved items"
        description="Everything you bookmarked — products to check later and opportunities to apply to."
      />

      <Tabs
        items={[
          { value: "listings", label: "Products", count: listings.length },
          { value: "opportunities", label: "Opportunities", count: opportunities.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "listings" ? (
        listings.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No saved products"
            description="Tap the heart on any marketplace listing to keep it here for later."
            actionLabel="Browse marketplace"
            actionTo="/student/marketplace"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <div key={l.id} className="relative">
                <ListingCard
                  listing={l}
                  saved
                  onToggleSave={() => {
                    toggleSaveListing(l.id);
                    toast.info("Removed from saved.");
                  }}
                />
              </div>
            ))}
          </div>
        )
      ) : opportunities.length === 0 ? (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No saved opportunities"
          description="Save internships and jobs to compare them before applying."
          actionLabel="Browse opportunities"
          actionTo="/student/opportunities"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {opportunities.map((o) => (
            <div key={o.id} className="relative">
              <OpportunityCard
                opportunity={o}
                saved
                onToggleSave={() => {
                  toggleSaveOpportunity(o.id);
                  toast.info("Removed from saved.");
                }}
              />
            </div>
          ))}
        </div>
      )}

      <Card className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
        <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <span>
          Saved items are stored locally in this prototype. Want recommendations?{" "}
          <Link to="/student/notifications" className="font-medium text-primary hover:underline">
            Check your notifications
          </Link>
          .
        </span>
      </Card>
    </div>
  );
}

export { Bookmark };
