import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  Heart,
  Share2,
  Flag,
  MessageCircle,
  BadgeCheck,
  Clock3,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Eye,
  Trash2,
  Loader2,
  Pencil,
} from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { ListingImageTile } from "@/components/ListingImageTile";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { EditListingModal } from "@/components/EditListingModal";
import { SafetyNotice } from "@/components/StatusBadges";
import { categoryLabel, conditionLabel } from "@/data/types";
import { displaySellerName, formatINR, formatDate, initialsOf, timeAgo } from "@/utils/format";
import {
  getProductById,
  backendProductToListing,
  listingById,
  toggleSaveListing,
  reportProduct,
  deleteProduct,
  getSimulatedSellerContact,
} from "@/services/marketplaceService";
import { getOrCreateConversation } from "@/services/store";
import { useKampnexa } from "@/hooks/useKampnexa";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/marketplace/$listingId")({
  loader: async ({ params }) => {
    try {
      const product = await getProductById(params.listingId);
      return {
        listing: backendProductToListing(product),
        collegeName: product.college_name,
        viewsCount: product.views_count,
        isBackend: true,
      };
    } catch {
      const fallback = listingById(params.listingId);
      if (!fallback) throw notFound();
      return {
        listing: fallback,
        collegeName: fallback.city,
        viewsCount: 1,
        isBackend: false,
      };
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.listing?.title
          ? `${loaderData.listing.title} — Kampnexa Marketplace`
          : "Listing — Kampnexa Campus Marketplace",
      },
      {
        name: "description",
        content:
          "View this student listing on Kampnexa: price, condition, college and safe handover details.",
      },
      { property: "og:title", content: "Listing — Kampnexa Campus Marketplace" },
      { property: "og:description", content: "View this student listing on Kampnexa." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ListingDetailPage,
  notFoundComponent: () => (
    <PageContainer className="py-20 text-center">
      <h1 className="text-2xl font-bold text-foreground">Listing not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This listing may have been removed or the link is incorrect.
      </p>
      <Link
        to="/student/marketplace"
        className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Back to marketplace
      </Link>
    </PageContainer>
  ),
});

function ListingDetailPage() {
  const { listing: initialListing, collegeName, viewsCount, isBackend } = Route.useLoaderData();
  const state = useKampnexa();
  const navigate = useNavigate();

  const [listing, setListing] = useState(initialListing);
  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reporting, setReporting] = useState(false);

  const saved = state.savedListings.includes(listing.id);
  const contact = getSimulatedSellerContact(listing);

  // Check if current user is the owner/seller
  const isOwner =
    state.user?.name?.toLowerCase() === listing.sellerName.toLowerCase() ||
    state.myListings.some((l) => l.id === listing.id);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Listing link copied to clipboard.");
    } catch {
      toast.info("Sharing was cancelled.");
    }
  };

  const handleContactAction = () => {
    setContactOpen(false);
    if (contact.preference === "in-app") {
      getOrCreateConversation(listing.sellerName, listing.id);
      toast.success("Opening chat with seller in Messages.");
      navigate({ to: "/student/messages" });
    } else {
      toast.info(`Seller preferred contact: ${contact.detail}`);
    }
  };

  const handleDeleteListing = async () => {
    setDeleting(true);
    try {
      if (isBackend) {
        await deleteProduct(listing.id);
      }
      toast.success("Listing removed successfully.");
      navigate({ to: "/student/marketplace" });
    } catch {
      toast.error("Failed to delete listing. Please try again.");
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!reportReason.trim()) {
      toast.error("Please provide a reason for reporting.");
      return;
    }
    setReporting(true);
    try {
      await reportProduct(listing.id, reportReason.trim());
      toast.success("Report submitted. Our moderation team will review this item.");
      setReportOpen(false);
      setReportReason("");
    } catch {
      toast.error("Failed to submit report.");
    } finally {
      setReporting(false);
    }
  };

  return (
    <PageContainer className="max-w-5xl">
      <Link
        to="/student/marketplace"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to marketplace
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Image display */}
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-border shadow-soft bg-secondary/30">
            {listing.images && listing.images.length > 0 ? (
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <ListingImageTile
                category={listing.category}
                title={listing.title}
                className="aspect-[4/3] w-full"
                iconSize={72}
              />
            )}
          </div>
          {viewsCount > 0 && (
            <div className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
              <Eye className="h-3.5 w-3.5" aria-hidden />
              <span>{viewsCount} campus view{viewsCount === 1 ? "" : "s"}</span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">{conditionLabel(listing.condition)}</Badge>
              <Badge tone="outline">{categoryLabel(listing.category)}</Badge>
              {listing.negotiable ? <Badge tone="neutral">Negotiable</Badge> : null}
            </div>
            <h1 className="mt-3 text-2xl font-bold text-foreground">{listing.title}</h1>
            <p className="mt-2 font-display text-3xl font-bold text-primary">
              {formatINR(listing.price)}
              {listing.negotiable ? (
                <span className="ml-2 text-sm font-medium text-muted-foreground">negotiable</span>
              ) : null}
            </p>
          </div>

          <Card className="p-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">College</dt>
                <dd className="font-medium text-foreground truncate" title={collegeName}>
                  {collegeName || "Campus Verified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Location</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> {listing.city || "Campus"}, {listing.state}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Posted</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-foreground">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden /> {timeAgo(listing.postedAt)} (
                  {formatDate(listing.postedAt)})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Seller prefers</dt>
                <dd className="font-medium capitalize text-foreground">
                  {contact.preference === "in-app" ? "In-app chat" : contact.preference}
                </dd>
              </div>
            </dl>
          </Card>

          <section>
            <h2 className="text-sm font-semibold text-foreground">Description</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
              {listing.description || "No description provided."}
            </p>
          </section>

          {/* Seller Trust Card */}
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <span className="gradient-primary flex h-11 w-11 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                {initialsOf(listing.sellerName)}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {displaySellerName(listing.sellerName)}
                  <span title="College-verified student">
                    <BadgeCheck className="h-4 w-4 text-success" aria-hidden />
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Verified student on Kampnexa · Identity protected
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button onClick={() => setContactOpen(true)}>
                <MessageCircle className="h-4 w-4" aria-hidden /> Contact seller
              </Button>
              <Button
                variant={saved ? "secondary" : "outline"}
                onClick={async () => {
                  const isSaved = await toggleSaveListing(listing.id);
                  toast.success(isSaved ? "Saved to your list." : "Removed from saved.");
                }}
              >
                <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden />
                {saved ? "Saved" : "Save listing"}
              </Button>
              <Button variant="outline" onClick={share}>
                <Share2 className="h-4 w-4" aria-hidden /> Share
              </Button>
              {isOwner ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setEditOpen(true)}
                  >
                    <Pencil className="h-4 w-4" aria-hidden /> Edit Listing
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => setDeleteOpen(true)}
                    disabled={deleting}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden /> Delete
                  </Button>
                </>
              ) : (
                <Button variant="outline" onClick={() => setReportOpen(true)}>
                  <Flag className="h-4 w-4" aria-hidden /> Report
                </Button>
              )}
            </div>
          </Card>

          <SafetyNotice>
            Inspect the item before paying. Prefer on-campus, public meetups during daytime. Never
            pay in advance or share OTPs. <strong>Report</strong> anything suspicious.
          </SafetyNotice>
        </div>
      </div>

      {/* Contact dialog */}
      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${displaySellerName(listing.sellerName)}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            The seller has chosen to be contacted via{" "}
            <strong className="capitalize">
              {contact.preference === "in-app" ? "in-app chat" : contact.preference}
            </strong>
            .
          </p>
          <div className="rounded-xl border border-border bg-secondary/50 p-4 text-center">
            <p className="text-sm font-semibold text-foreground">{contact.detail}</p>
          </div>
          <Button className="w-full" onClick={handleContactAction}>
            {contact.preference === "in-app" ? "Open chat in Messages" : "Done"}
          </Button>
        </div>
      </Modal>

      {/* Report dialog */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this listing"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Please let our moderation team know why this item is inappropriate or violates campus rules:
          </p>
          <textarea
            className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            rows={3}
            placeholder="e.g. Inappropriate item, misleading pricing, duplicate listing..."
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleReportSubmit} disabled={reporting || !reportReason.trim()}>
              {reporting ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                </span>
              ) : (
                "Submit report"
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Delete dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete listing"
        message="Are you sure you want to remove this listing? This action cannot be undone."
        confirmLabel="Delete listing"
        danger
        onConfirm={handleDeleteListing}
      />

      <EditListingModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        listingId={listing.id}
        initialData={{
          title: listing.title,
          price: listing.price,
          condition: listing.condition,
          description: listing.description || "",
          negotiable: listing.negotiable,
          contactPreference: contact.preference,
          categorySlug: listing.category,
          imageUrl: listing.images?.[0] || null,
        }}
        onSuccess={(updated) => {
          setListing(backendProductToListing(updated));
        }}
      />

      <p className="flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
        Kampnexa never asks for payments on the platform — all transactions happen in person between
        students.
      </p>
    </PageContainer>
  );
}
