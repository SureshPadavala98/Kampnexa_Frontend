import { Link } from "@tanstack/react-router";
import { Heart, MapPin, Clock3, BadgeCheck } from "lucide-react";
import type { Listing } from "@/data/types";
import { categoryLabel, conditionLabel } from "@/data/types";
import { collegeShortName, formatINR, timeAgo } from "@/utils/format";
import { Badge } from "@/components/ui/kampnexa-badge";
import { ListingImageTile } from "@/components/ListingImageTile";
import { cn } from "@/lib/utils";

export function ListingCard({
  listing,
  saved,
  onToggleSave,
}: {
  listing: Listing;
  saved: boolean;
  /** Omit to hide the save button (e.g. on the seller's own listings). */
  onToggleSave?: () => void;
}) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-shadow hover:shadow-card">
      <Link
        to="/student/marketplace/$listingId"
        params={{ listingId: listing.id }}
        className="block"
        aria-label={`View ${listing.title}`}
      >
        <ListingImageTile
          category={listing.category}
          title={listing.title}
          imageUrl={listing.images?.[0]}
          className="h-40 w-full"
        />
      </Link>
      {onToggleSave && !listing.isOwner ? (
        <button
          onClick={onToggleSave}
          aria-label={saved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`}
          aria-pressed={saved}
          className={cn(
            "absolute right-3 top-3 rounded-full p-2 backdrop-blur transition-colors",
            saved
              ? "bg-primary text-primary-foreground"
              : "bg-white/85 text-foreground hover:bg-white",
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} />
        </button>
      ) : null}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold text-foreground">
            <Link
              to="/student/marketplace/$listingId"
              params={{ listingId: listing.id }}
              className="hover:text-primary"
            >
              {listing.title}
            </Link>
          </h3>
          <span className="font-display text-lg font-bold text-primary">
            {formatINR(listing.price)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="primary">{conditionLabel(listing.condition)}</Badge>
          <Badge tone="outline">{listing.categoryName || categoryLabel(listing.category)}</Badge>
          {listing.negotiable ? <Badge tone="neutral">Negotiable</Badge> : null}
          {listing.status === "sold" ? <Badge tone="danger">Sold</Badge> : null}
          {listing.status === "reserved" ? <Badge tone="warning">Reserved</Badge> : null}
        </div>
        <div className="mt-auto flex items-center justify-between pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              {listing.collegeName
                ? `${collegeShortName(listing.collegeName, listing.collegeShortName)}${listing.city ? ` · ${listing.city}` : ""}`
                : listing.city
                  ? `${listing.city}${listing.state ? ", " + listing.state : ""}`
                  : "Campus"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5" aria-hidden />
            {timeAgo(listing.postedAt)}
          </span>
        </div>
      </div>
    </article>
  );
}

export function VerifiedBadge({ label = "Verified employer" }: { label?: string }) {
  return (
    <Badge tone="success">
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
      {label}
    </Badge>
  );
}
