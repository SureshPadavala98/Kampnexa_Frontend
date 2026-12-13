import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Store,
  BriefcaseBusiness,
  GraduationCap,
  ShieldCheck,
  IndianRupee,
  Handshake,
  Search,
  UserCheck,
  MessagesSquare,
  Lock,
  Eye,
  Flag,
} from "lucide-react";
import { toast } from "sonner";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PageContainer } from "@/components/PageContainer";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { Button } from "@/components/ui/kampnexa-button";
import { SectionHeading } from "@/components/ui/kampnexa-tabs";
import { getProducts, toggleSaveProduct } from "@/services/marketplaceService";
import { getOpportunities, toggleSaveOpportunity } from "@/services/opportunityService";
import { useStudentAction } from "@/hooks/useStudentAction";
import { errorMessage } from "@/lib/apiClient";
import { CardSkeletonGrid } from "@/components/ui/kampnexa-skeleton";
import type { Listing, Opportunity } from "@/data/types";
import heroIllustration from "@/assets/hero-illustration.png";
import { canonical, STRUCTURED_DATA } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Kampnexa — Buy. Sell. Grow. | Your Campus. Your Next Move." },
      {
        name: "description",
        content:
          "India's multi-college student platform: buy and sell second-hand books, laptops, cycles and hostel essentials, and discover internships, fresher jobs, hackathons and scholarships.",
      },
      { property: "og:title", content: "Kampnexa — Buy. Sell. Grow." },
      {
        property: "og:description",
        content:
          "Campus marketplace and career opportunities for students across Indian colleges. Free for students.",
      },
      { property: "og:type", content: "website" },
      ...canonical("/").meta,
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: canonical("/").links,
    scripts: [{ type: "application/ld+json", children: STRUCTURED_DATA }],
  }),
  component: LandingPage,
});

const FEATURES = [
  {
    icon: Store,
    title: "Campus Marketplace",
    text: "Buy and sell books, laptops, cycles and hostel essentials with students on your campus — no shipping, no strangers.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Internships & Jobs",
    text: "Curated internships, fresher roles, part-time work, hackathons and scholarships — posted for student life, not spam.",
  },
  {
    icon: GraduationCap,
    title: "Multiple Colleges",
    text: "One platform for every college in your city. Filter listings and opportunities by campus, city and state.",
  },
  {
    icon: ShieldCheck,
    title: "Verified & Safe",
    text: "College verification for students, verified badges for employers, masked seller details and one-tap reporting.",
  },
  {
    icon: IndianRupee,
    title: "Free for Students",
    text: "No listing fees, no commission, no paywalled features. Kampnexa is free for every verified student.",
  },
];

const STEPS = [
  {
    icon: UserCheck,
    title: "Verify your college",
    text: "Sign up with any email, pick your campus and get verified so buyers and employers know you're real.",
  },
  {
    icon: Search,
    title: "List or discover",
    text: "Post what you're selling in under a minute, or search the marketplace and opportunities board by campus and price.",
  },
  {
    icon: MessagesSquare,
    title: "Meet, apply, grow",
    text: "Chat in-app, meet safely on campus for handovers, and apply to opportunities with your saved resume in one tap.",
  },
];

function LandingPage() {
  const ensureStudent = useStudentAction();
  const [featured, setFeatured] = useState<Listing[] | null>(null);
  const [popular, setPopular] = useState<Opportunity[] | null>(null);
  const [featuredFailed, setFeaturedFailed] = useState(false);
  const [popularFailed, setPopularFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    getProducts({ sort: "newest", pageSize: 6 })
      .then((page) => mounted && setFeatured(page.items))
      .catch(() => {
        if (!mounted) return;
        setFeaturedFailed(true);
        setFeatured([]);
      });
    getOpportunities({ sort: "newest", page_size: 6 })
      .then((page) => mounted && setPopular(page.items))
      .catch(() => {
        if (!mounted) return;
        setPopularFailed(true);
        setPopular([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const toggleListing = async (id: string) => {
    if (!ensureStudent()) return;
    try {
      const saved = await toggleSaveProduct(id);
      setFeatured((prev) => prev?.map((l) => (l.id === id ? { ...l, isSaved: saved } : l)) ?? prev);
      toast.success(saved ? "Saved to your list." : "Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't update saved items."));
    }
  };

  const toggleOpp = async (id: string) => {
    if (!ensureStudent()) return;
    try {
      const saved = await toggleSaveOpportunity(id);
      setPopular((prev) => prev?.map((o) => (o.id === id ? { ...o, isSaved: saved } : o)) ?? prev);
      toast.success(saved ? "Saved opportunity." : "Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't update saved items."));
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="section-tint overflow-hidden">
          <PageContainer className="grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden />
                Multi-college student platform · kampnexa.com
              </p>
              <h1 className="mt-4 text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                Buy. Sell. <span className="text-gradient-primary">Grow.</span>
              </h1>
              <p className="mt-2 font-display text-lg font-semibold text-primary">
                Your Campus. Your Next Move.
              </p>
              <p className="mt-4 max-w-lg text-base text-muted-foreground">
                Kampnexa is where Indian college students buy and sell second-hand products on their
                own campus — and find internships, fresher jobs, hackathons and scholarships across
                multiple colleges. Safe, verified and completely free.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/signup"
                  className="gradient-primary inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold text-primary-foreground shadow-glow transition-opacity hover:opacity-90"
                >
                  Get Started Free <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  to="/student/marketplace"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground shadow-soft transition-colors hover:bg-secondary"
                >
                  Explore Marketplace
                </Link>
              </div>
              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 text-center">
                {[
                  ["₹0", "Fees for students"],
                  ["✓", "Verified colleges"],
                  ["1:1", "In-app chat"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-border bg-card p-3 shadow-soft"
                  >
                    <dt className="font-display text-xl font-bold text-primary">{value}</dt>
                    <dd className="mt-0.5 text-[11px] text-muted-foreground">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <img
              src={heroIllustration}
              width={1024}
              height={1024}
              alt="Illustration of college students exchanging books and a laptop on campus"
              className="mx-auto w-full max-w-lg rounded-3xl"
            />
          </PageContainer>
        </section>

        {/* Features */}
        <PageContainer className="py-16">
          <SectionHeading
            title="Everything a campus needs"
            className="justify-center text-center"
          />
          <p className="-mt-2 mb-8 text-center text-sm text-muted-foreground">
            One platform for the things students actually need each semester.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-soft"
              >
                <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </PageContainer>

        {/* Featured listings */}
        <section className="section-tint py-16">
          <PageContainer>
            <SectionHeading
              title="Featured on campus marketplaces"
              action={
                <Link
                  to="/student/marketplace"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  View all <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              }
            />
            {featured === null ? (
              <CardSkeletonGrid count={3} />
            ) : featured.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                {featuredFailed
                  ? "Couldn't load listings right now. Please refresh to try again."
                  : "No listings yet — be the first to sell something on your campus."}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    saved={listing.isSaved}
                    onToggleSave={() => toggleListing(listing.id)}
                  />
                ))}
              </div>
            )}
          </PageContainer>
        </section>

        {/* Popular opportunities */}
        <PageContainer className="py-16">
          <SectionHeading
            title="Popular internships & jobs"
            action={
              <Link
                to="/student/opportunities"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                View all <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            }
          />
          {popular === null ? (
            <CardSkeletonGrid count={3} />
          ) : popular.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {popularFailed
                ? "Couldn't load opportunities right now. Please refresh to try again."
                : "New opportunities are posted regularly. Check back soon."}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((o) => (
                <OpportunityCard
                  key={o.id}
                  opportunity={o}
                  saved={o.isSaved}
                  applied={o.hasApplied}
                  onToggleSave={() => toggleOpp(o.id)}
                />
              ))}
            </div>
          )}
        </PageContainer>

        {/* How it works */}
        <section id="how-it-works" className="section-tint scroll-mt-20 py-16">
          <PageContainer>
            <SectionHeading title="How Kampnexa works" className="justify-center text-center" />
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <div
                  key={step.title}
                  className="relative rounded-2xl border border-border bg-card p-6 shadow-soft"
                >
                  <span className="gradient-primary absolute -top-3 left-6 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="mb-4 mt-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <step.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{step.text}</p>
                </div>
              ))}
            </div>
          </PageContainer>
        </section>

        {/* About / benefits */}
        <PageContainer id="about" className="scroll-mt-20 py-16">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                Built by students who know the struggle
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Every semester, graduating students sell good laptops, cycles and books for a
                fraction of their value — while freshers overpay for the same things new. And every
                summer, thousands of good internships go unfilled because they never reach the right
                campus.
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                Kampnexa connects colleges across Andhra Pradesh, Telangana and beyond into one
                trusted network: verified students, on-campus handovers, and opportunities curated
                for student life.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Sell in under a minute — no listing fees ever",
                  "Opportunities matched to your skills and campus",
                  "One profile, one resume, every application tracked",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm text-foreground">
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-xs font-bold text-success"
                      aria-hidden
                    >
                      ✓
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: Handshake,
                  title: "On-campus handovers",
                  text: "Meet inside your own college — no couriers, no shipping risk.",
                },
                {
                  icon: Eye,
                  title: "Transparent listings",
                  text: "Real photos, real condition labels, real college names.",
                },
                {
                  icon: Lock,
                  title: "Privacy first",
                  text: "Sellers stay anonymous until they choose to share contact details.",
                },
                {
                  icon: Flag,
                  title: "Report in one tap",
                  text: "Every listing can be flagged for review by moderators.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-border bg-card p-5 shadow-soft"
                >
                  <card.icon className="mb-3 h-5 w-5 text-primary" aria-hidden />
                  <h3 className="text-sm font-semibold text-foreground">{card.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </PageContainer>

        {/* Trust & safety */}
        <section id="trust" className="section-tint scroll-mt-20 py-16">
          <PageContainer>
            <div className="mx-auto max-w-3xl text-center">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-success/15 text-success">
                <ShieldCheck className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                Trust &amp; safety, by design
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Trading and hiring with strangers online is risky. Kampnexa reduces that risk at
                every step — college verification for students, verified-employer badges, masked
                seller identities, and clear safety rules for every meetup.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                "Meet in public campus spaces during daytime and bring a friend if you can.",
                "Inspect items and test electronics before paying — never pay in advance for handovers.",
                "Never share OTPs, card PINs or bank details. Report anything suspicious in one tap.",
              ].map((rule) => (
                <div
                  key={rule}
                  className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground shadow-soft"
                >
                  {rule}
                </div>
              ))}
            </div>
          </PageContainer>
        </section>

        {/* Final CTA */}
        <PageContainer className="py-16">
          <div className="gradient-primary rounded-3xl px-6 py-14 text-center shadow-glow sm:px-12">
            <h2 className="text-2xl font-bold text-primary-foreground sm:text-3xl">
              Your campus. Your next move.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/85">
              Join Kampnexa free, verify your college and start trading and applying today.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/signup"
                className="inline-flex h-12 items-center rounded-xl bg-white px-6 text-sm font-semibold text-primary shadow-lg transition-opacity hover:opacity-90"
              >
                Get Started Free
              </Link>
              <Link
                to="/student/opportunities"
                className="inline-flex h-12 items-center rounded-xl border border-white/40 px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-white/10"
              >
                Browse Opportunities
              </Link>
              <Link
                to="/signup"
                search={{ role: "employer" }}
                className="inline-flex h-12 items-center rounded-xl border border-white/40 px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-white/10"
              >
                Hiring? Post an opportunity
              </Link>
            </div>
          </div>
        </PageContainer>
      </main>
      <PublicFooter />
    </div>
  );
}
