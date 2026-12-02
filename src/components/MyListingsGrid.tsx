import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { EditListingModal } from "@/components/EditListingModal";
import type { Listing } from "@/data/types";

interface MyListingsGridProps {
  listings: Listing[];
  /** Called with the saved listing after an edit, so the parent can update its list. */
  onUpdated: (listing: Listing) => void;
  className?: string;
}

/** The signed-in student's own listings, each with quick Edit / View actions. */
export function MyListingsGrid({ listings, onUpdated, className }: MyListingsGridProps) {
  const [editing, setEditing] = useState<Listing | null>(null);

  return (
    <>
      <div className={className ?? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
        {listings.map((l) => (
          <div key={l.id}>
            <ListingCard listing={l} saved={false} />
            <div className="mt-1.5 flex items-center justify-between px-1">
              <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                Your listing
              </span>
              <div className="flex items-center gap-3">
                {l.status !== "removed" ? (
                  <button
                    type="button"
                    onClick={() => setEditing(l)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Pencil className="h-3 w-3" aria-hidden /> Edit
                  </button>
                ) : null}
                <Link
                  to="/student/marketplace/$listingId"
                  params={{ listingId: l.id }}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  View →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing ? (
        <EditListingModal
          open
          listing={editing}
          onClose={() => setEditing(null)}
          onSaved={onUpdated}
        />
      ) : null}
    </>
  );
}
