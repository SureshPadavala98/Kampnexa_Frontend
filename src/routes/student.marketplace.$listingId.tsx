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
} from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { ListingImageTile } from "@/components/ListingImageTile";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { SafetyNotice, DemoNote } from "@/components/StatusBadges";
import { collegeById, collegeShortName } from "@/data/colleges";
import { categoryLabel, conditionLabel } from "@/data/types";
import { displaySellerName, formatINR, formatDate, initialsOf, timeAgo } from "@/utils/format";
import {
  listingById,
  toggleSaveListing,
  reportListing,
  getSimulatedSellerContact,
} from "@/services/marketplaceService";
import { getOrCreateConversation } from "@/services/store";
import { useKampnexa } from "@/hooks/useKampnexa";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/marketplace/$listingId")({
  loader: ({ params }) => {
    const listing = listingById(params.listingId);
    if (!listing) throw notFound();
    return { listingId: params.listingId };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: "Listing — Kampnexa Campus Marketplace" },
      {
        name: "description",
        content:
          "View this student listing on Kampnexa: price, condition, college and safe handover details.",
      },
      { property: "og:title", content: "Listing — Kampnexa Campus Marketplace" },
      { property: "og:description", content: "View this student listing on Kampnexa." },
      { property: "og:type", content: "website" },
      ...(loaderData ? [] : []),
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
  const { listingId } = Route.useParams();
  const listing = listingById(listingId)!;
  const state = useKampnexa();
  const navigate = useNavigate();
  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const saved = state.savedListings.includes(listing.id);
  const college = collegeById(listing.collegeId);
  const contact = getSimulatedSellerContact(listing);

  const share = async () => {
    const url = `${window.location.origin}/student/marketplace/${listing.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard.");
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
      toast.info("Seller contact preference shown above.");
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
        {/* Image gallery */}
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border border-border shadow-soft">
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
          {listing.images && listing.images.length > 1 ? (
            <div className="flex gap-2">
              {listing.images.slice(1, 5).map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`${listing.title} view ${i + 2}`}
                  className="h-20 w-20 rounded-xl border border-border object-cover"
                />
              ))}
            </div>
          ) : null}
          <p className="rounded-xl bg-secondary px-4 py-2.5 text-xs text-secondary-foreground">
            Photo placeholders are used in this prototype; real listings will show seller-uploaded
            images.
          </p>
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
                <dd className="font-medium text-foreground">
                  {college ? collegeShortName(college.name) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Location</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> {listing.city}, {listing.state}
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
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {listing.description}
            </p>
          </section>

          {/* Seller — identity masked by design */}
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
                  College-verified student · identity protected
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Full names and contact details stay private. Contact details are shared only when the
              seller opted in and you use the contact action.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button onClick={() => setContactOpen(true)}>
                <MessageCircle className="h-4 w-4" aria-hidden /> Contact seller
              </Button>
              <Button
                variant={saved ? "secondary" : "outline"}
                onClick={() => {
                  const isSaved = toggleSaveListing(listing.id);
                  toast.success(isSaved ? "Saved to your list." : "Removed from saved.");
                }}
              >
                <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden />
                {saved ? "Saved" : "Save listing"}
              </Button>
              <Button variant="outline" onClick={share}>
                <Share2 className="h-4 w-4" aria-hidden /> Share
              </Button>
              <Button variant="outline" onClick={() => setReportOpen(true)}>
                <Flag className="h-4 w-4" aria-hidden /> Report
              </Button>
            </div>
          </Card>

          <SafetyNotice>
            Inspect the item before paying. Prefer on-campus, public meetups during daytime. Never
            pay in advance or share OTPs. <strong>Report</strong> anything suspicious.
          </SafetyNotice>
        </div>
      </div>

      {/* Contact dialog — simulated */}
      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${displaySellerName(listing.sellerName)}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            The seller opted in to be contacted via{" "}
            <strong className="capitalize">
              {contact.preference === "in-app" ? "in-app chat" : contact.preference}
            </strong>
            . Here's what this prototype shows (never real data):
          </p>
          <p className="rounded-xl bg-secondary px-4 py-3 text-center text-sm font-medium text-secondary-foreground">
            {contact.detail}
          </p>
          <DemoNote>
            This is a simulated contact action. In-app messaging is maintained locally on this
            device.
          </DemoNote>
          <Button className="w-full" onClick={handleContactAction}>
            {contact.preference === "in-app" ? "Open chat in Messages" : "I understand — close"}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this listing"
        message="Thanks for keeping Kampnexa safe. In production this would notify moderators with your reason; in this prototype it is only recorded locally."
        confirmLabel="Submit report"
        onConfirm={() => {
          reportListing(listing.id, "reported from listing page");
          toast.success("Report submitted (demo). Moderators would review it in production.");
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
