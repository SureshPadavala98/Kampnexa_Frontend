import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  Phone,
  Mail,
  Pencil,
} from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { ListingImageTile } from "@/components/ListingImageTile";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { Select } from "@/components/ui/kampnexa-input";
import { Skeleton } from "@/components/ui/kampnexa-skeleton";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { EditListingModal } from "@/components/EditListingModal";
import { SafetyNotice } from "@/components/StatusBadges";
import { conditionLabel, type Listing, type ListingStatus } from "@/data/types";
import { formatINR, formatDate, initialsOf, timeAgo } from "@/utils/format";
import {
  getProductById,
  toggleSaveProduct,
  reportProduct,
  deleteProduct,
  contactSeller,
  updateProductStatus,
} from "@/services/marketplaceService";
import { ApiError, errorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/marketplace/$listingId")({
  head: () => ({
    meta: [
      { title: "Listing — Kampnexa Campus Marketplace" },
      {
        name: "description",
        content:
          "View this student listing on Kampnexa: price, condition, college and safe handover details.",
      },
    ],
  }),
  component: ListingDetailPage,
});

const CONTACT_LABEL: Record<Listing["contactPreference"], string> = {
  "in-app": "In-app chat",
  phone: "Phone",
  email: "Email",
};

const STATUS_OPTIONS: {
  value: Extract<ListingStatus, "active" | "reserved" | "sold">;
  label: string;
}[] = [
  { value: "active", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
];

function ListingDetailPage() {
  const { listingId } = Route.useParams();
  const navigate = useNavigate();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loadError, setLoadError] = useState<{ notFound: boolean; message: string } | null>(null);

  const [contactOpen, setContactOpen] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reporting, setReporting] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setListing(null);
    setLoadError(null);
    getProductById(listingId)
      .then((l) => active && setListing(l))
      .catch((err) => {
        if (!active) return;
        setLoadError({
          notFound: err instanceof ApiError && err.status === 404,
          message: errorMessage(err, "Couldn't load this listing."),
        });
      });
    return () => {
      active = false;
    };
  }, [listingId]);

  if (loadError) {
    return (
      <PageContainer className="py-20 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          {loadError.notFound ? "Listing not found" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {loadError.notFound
            ? "This listing may have been sold, removed, or the link is incorrect."
            : loadError.message}
        </p>
        <Link
          to="/student/marketplace"
          className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Back to marketplace
        </Link>
      </PageContainer>
    );
  }

  if (!listing) {
    return (
      <PageContainer className="max-w-5xl">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </PageContainer>
    );
  }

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
      // user cancelled the share sheet
    }
  };

  const toggleSave = async () => {
    try {
      const isSaved = await toggleSaveProduct(listing.id);
      setListing({ ...listing, isSaved });
      toast.success(isSaved ? "Saved to your list." : "Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const openChat = async () => {
    setContacting(true);
    try {
      const conversationId = await contactSeller(listing.id);
      setContactOpen(false);
      navigate({ to: "/student/messages", search: { c: conversationId } });
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't start a chat with the seller."));
    } finally {
      setContacting(false);
    }
  };

  const changeStatus = async (status: Extract<ListingStatus, "active" | "reserved" | "sold">) => {
    setStatusSaving(true);
    try {
      const updated = await updateProductStatus(listing.id, status);
      setListing({ ...updated, isOwner: true });
      toast.success(
        status === "sold"
          ? "Marked as sold."
          : status === "reserved"
            ? "Marked as reserved."
            : "Listing is available again.",
      );
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't update the listing."));
    } finally {
      setStatusSaving(false);
    }
  };

  const handleDeleteListing = async () => {
    setDeleting(true);
    try {
      await deleteProduct(listing.id);
      toast.success("Listing removed.");
      navigate({ to: "/student/marketplace" });
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete listing."));
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const handleReportSubmit = async () => {
    if (reportReason.trim().length < 5) {
      toast.error("Please describe the problem in a few words.");
      return;
    }
    setReporting(true);
    try {
      const message = await reportProduct(listing.id, reportReason.trim());
      toast.success(message || "Report submitted. Our moderators will review this listing.");
      setReportOpen(false);
      setReportReason("");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to submit report."));
    } finally {
      setReporting(false);
    }
  };

  const unavailable = listing.status === "sold" || listing.status === "reserved";

  return (
    <PageContainer className="max-w-5xl">
      <Link
        to="/student/marketplace"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to marketplace
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-border bg-secondary/30 shadow-soft">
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
          {listing.viewsCount ? (
            <div className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
              <Eye className="h-3.5 w-3.5" aria-hidden />
              <span>
                {listing.viewsCount} view{listing.viewsCount === 1 ? "" : "s"}
              </span>
            </div>
          ) : null}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {listing.status === "sold" ? <Badge tone="danger">Sold</Badge> : null}
              {listing.status === "reserved" ? <Badge tone="warning">Reserved</Badge> : null}
              <Badge tone="primary">{conditionLabel(listing.condition)}</Badge>
              <Badge tone="outline">{listing.categoryName}</Badge>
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
                <dd className="truncate font-medium text-foreground" title={listing.collegeName}>
                  {listing.collegeName || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Location</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {[listing.city, listing.state].filter(Boolean).join(", ") || "—"}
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
                <dd className="font-medium text-foreground">
                  {CONTACT_LABEL[listing.contactPreference]}
                </dd>
              </div>
            </dl>
          </Card>

          <section>
            <h2 className="text-sm font-semibold text-foreground">Description</h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {listing.description || "No description provided."}
            </p>
          </section>

          {listing.isOwner ? (
            <Card className="space-y-4 p-4">
              <div>
                <p className="text-sm font-semibold text-foreground">This is your listing</p>
                <p className="text-xs text-muted-foreground">
                  Update its status so buyers know whether it's still available.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label="Listing status"
                  value={
                    listing.status === "removed" || listing.status === "expired"
                      ? "active"
                      : listing.status
                  }
                  disabled={statusSaving}
                  onChange={(e) => changeStatus(e.target.value as "active" | "reserved" | "sold")}
                  className="w-40"
                >
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
                {statusSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : null}
                <Button variant="outline" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-4 w-4" aria-hidden /> Edit
                </Button>
                <Button variant="outline" onClick={share}>
                  <Share2 className="h-4 w-4" aria-hidden /> Share
                </Button>
                <Button variant="danger" onClick={() => setDeleteOpen(true)} disabled={deleting}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Delete
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <span className="gradient-primary flex h-11 w-11 items-center justify-center rounded-full font-display text-sm font-bold text-primary-foreground">
                  {initialsOf(listing.sellerName)}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    {listing.sellerName}
                    <span title="College-verified student">
                      <BadgeCheck className="h-4 w-4 text-success" aria-hidden />
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Verified student · Identity protected
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button onClick={() => setContactOpen(true)} disabled={listing.status === "sold"}>
                  <MessageCircle className="h-4 w-4" aria-hidden /> Contact seller
                </Button>
                <Button variant={listing.isSaved ? "secondary" : "outline"} onClick={toggleSave}>
                  <Heart className={cn("h-4 w-4", listing.isSaved && "fill-current")} aria-hidden />
                  {listing.isSaved ? "Saved" : "Save listing"}
                </Button>
                <Button variant="outline" onClick={share}>
                  <Share2 className="h-4 w-4" aria-hidden /> Share
                </Button>
                <Button variant="outline" onClick={() => setReportOpen(true)}>
                  <Flag className="h-4 w-4" aria-hidden /> Report
                </Button>
              </div>
              {unavailable ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {listing.status === "sold"
                    ? "This item has been sold."
                    : "The seller has reserved this item for another buyer. You can still message them."}
                </p>
              ) : null}
            </Card>
          )}

          <SafetyNotice>
            Inspect the item before paying. Prefer on-campus, public meetups during daytime. Never
            pay in advance or share OTPs. <strong>Report</strong> anything suspicious.
          </SafetyNotice>
        </div>
      </div>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${listing.sellerName}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            The seller prefers to be contacted by{" "}
            <strong>{CONTACT_LABEL[listing.contactPreference].toLowerCase()}</strong>.
          </p>
          {listing.contactValue ? (
            <a
              href={
                listing.contactPreference === "phone"
                  ? `tel:${listing.contactValue}`
                  : `mailto:${listing.contactValue}`
              }
              className="flex items-center justify-center gap-2 rounded-xl border border-border bg-secondary/50 p-4 text-sm font-semibold text-foreground hover:bg-secondary"
            >
              {listing.contactPreference === "phone" ? (
                <Phone className="h-4 w-4" aria-hidden />
              ) : (
                <Mail className="h-4 w-4" aria-hidden />
              )}
              {listing.contactValue}
            </a>
          ) : null}
          <Button
            className="w-full"
            variant={listing.contactValue ? "outline" : "primary"}
            onClick={openChat}
            disabled={contacting}
          >
            {contacting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageCircle className="h-4 w-4" />
            )}
            Message in Kampnexa
          </Button>
        </div>
      </Modal>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report this listing">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tell our moderators what's wrong with this listing. Your report is anonymous to the
            seller.
          </p>
          <textarea
            className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            rows={3}
            maxLength={500}
            placeholder="e.g. Prohibited item, misleading price, scam attempt…"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleReportSubmit} disabled={reporting || !reportReason.trim()}>
              {reporting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Submit report
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete listing"
        message="Remove this listing from the marketplace? This can't be undone."
        confirmLabel="Delete listing"
        danger
        onConfirm={handleDeleteListing}
      />

      {listing.isOwner ? (
        <EditListingModal
          open={editOpen}
          listing={listing}
          onClose={() => setEditOpen(false)}
          onSaved={setListing}
        />
      ) : null}

      <p className="flex items-center justify-center gap-2 pt-6 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
        Kampnexa never takes payments — transactions happen in person between students.
      </p>
    </PageContainer>
  );
}
