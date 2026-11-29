import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Store,
  BriefcaseBusiness,
  SendHorizontal,
  FileText,
  Bookmark,
  ArrowRight,
  Bell,
  CircleCheck,
  Clock3,
  ShieldCheck,
  Sparkles, MessageSquare,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { VerificationBadge } from "@/components/StatusBadges";
import { Card } from "@/components/ui/kampnexa-badge";
import { collegeById, collegeShortName } from "@/data/colleges";
import {
  getProducts,
  backendProductToListing,
  queryListings,
  toggleSaveListing,
  getMyProducts, getSavedProducts,
} from "@/services/marketplaceService";
import type { Listing, Opportunity } from "@/data/types";
import {
  getOpportunities,
  toggleSaveOpportunity,
  getMyApplications,
  queryOpportunities, getSavedOpportunities,
} from "@/services/opportunityService";
import { backendOpportunityToFrontend } from "@/types/opportunity";
import { getResume } from "@/services/resumeService";
import { getStudentProfile } from "@/services/profileService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { setState } from "@/services/store";
import { statusLabel } from "@/data/types";
import { formatDate, initialsOf, timeAgo } from "@/utils/format";
import { toast } from "sonner";
import campusBanner from "@/assets/campus-banner.png";

export const Route = createFileRoute("/student/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Kampnexa" },
      {
        name: "description",
        content:
          "Your Kampnexa student dashboard: listings, opportunities, applications and activity.",
      },
      { property: "og:title", content: "Dashboard — Kampnexa" },
      {
        property: "og:description",
        content:
          "Your Kampnexa student dashboard: listings, opportunities, applications and activity.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: DashboardPage,
});

const QUICK_LINKS = [
  { label: "Buy & Sell", to: "/student/marketplace", icon: Store },
  { label: "Opportunities", to: "/student/opportunities", icon: BriefcaseBusiness },
  { label: "My Resume", to: "/student/resume", icon: SendHorizontal },
  { label: "Applications", to: "/student/applications", icon: FileText },
  { label: "Saved", to: "/student/saved", icon: Bookmark },
  { label: "Messages", to: "/student/messages", icon: MessageSquare },
] as const;

function DashboardPage() {
  const state = useKampnexa();
  const [liveCollege, setLiveCollege] = useState<College | null>(state.college ?? null);
  const college = liveCollege || state.college || (state.collegeId ? collegeById(state.collegeId) : null);
  const name = state.profile?.fullName || state.user?.name || "Student";

  const [liveListings, setLiveListings] = useState<Listing[]>([]);
  const [liveOpps, setLiveOpps] = useState<Opportunity[]>([]);
  const [appCount, setAppCount] = useState(state.applications.length);
  const [myListingCount, setMyListingCount] = useState(state.myListings.length);
  const [profileCompletion, setProfileCompletion] = useState(
    state.verification === "verified" ? 85 : 60,
  );

  useEffect(() => {
    let active = true;

    // Concurrently load live data
    Promise.allSettled([
      getProducts({ page_size: 3 }),
      getOpportunities({ page_size: 3 }),
      getMyApplications(),
      getResume().catch(() => null),
      getStudentProfile().catch(() => null),
      getMyProducts().catch(() => null),
    ]).then(([prodRes, oppRes, appRes, , profRes, myProdRes]) => {
      if (!active) return;

      if (prodRes.status === "fulfilled" && prodRes.value?.results) {
        setLiveListings(prodRes.value.results.map(backendProductToListing));
      }
      if (oppRes.status === "fulfilled" && oppRes.value?.results) {
        setLiveOpps(oppRes.value.results.map(backendOpportunityToFrontend));
      }
      if (appRes.status === "fulfilled" && appRes.value?.results) {
        setAppCount(appRes.value.results.length);
      }
      if (profRes.status === "fulfilled" && profRes.value) {
        setProfileCompletion(profRes.value.profile_completion_percentage || 75);
        if (profRes.value.college) {
          setLiveCollege(profRes.value.college);
        }
      }
      if (myProdRes.status === "fulfilled" && myProdRes.value?.results) {
        setMyListingCount(myProdRes.value.results.length);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const currentVerification =
    (liveCollege?.is_verified || state.verification === "verified") && !!college
      ? "verified"
      : state.verification || "unverified";

  const fallbackListings = queryListings({ sort: "newest", pageSize: 3 }).items;
  const recommendedListings = liveListings.length > 0 ? liveListings : fallbackListings;
  const fallbackOpps = queryOpportunities({ sort: "newest" }).slice(0, 3);
  const recommendedOpps = liveOpps.length > 0 ? liveOpps : fallbackOpps;
  const recentApps = state.applications.slice(0, 3);
  const unread = state.notifications.filter((n) => !n.read);
  const totalSaved = state.savedListings.length + state.savedOpportunities.length;

  const activity: { icon: typeof CircleCheck; text: string; at: string }[] = [
    ...recentApps.map((a) => ({
      icon: FileText,
      text: `Application ${statusLabel(a.status)}`,
      at: a.appliedAt,
    })),
    ...state.myListings.map((l) => ({
      icon: Store,
      text: `You listed “${l.title}”`,
      at: l.postedAt,
    })),
    ...state.savedOpportunities
      .slice(0, 2)
      .map((id) => ({ icon: Bookmark, text: `Bookmarked opportunity`, at: "Recently" })),
  ].slice(0, 5);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Good to see you, ${name.split(" ")[0]}!`}
        description="Here's what's happening across your campus and your next move."
        action={
          <Link
            to="/student/sell"
            className="gradient-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            <Store className="h-4 w-4" aria-hidden /> Sell an item
          </Link>
        }
      />

      {/* Unverified Alert Banner */}
      {currentVerification !== "verified" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground">
          <div className="flex items-center gap-2.5">
            <Clock3 className="h-5 w-5 text-warning shrink-0" aria-hidden />
            <span>
              Your college affiliation is not verified yet. Complete email OTP verification to unlock
              full campus marketplace and opportunities.
            </span>
          </div>
          <Link
            to="/verify-college"
            className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Verify college now →
          </Link>
        </div>
      )}

      {/* College & verification */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <span className="gradient-primary flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-bold text-primary-foreground">
            {initialsOf(name)}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {college ? collegeShortName(college.name) : "No college selected yet"}
            </p>
            <p className="text-xs text-muted-foreground">
              {college
                ? `${college.city}, ${college.state}`
                : "Select your college to unlock campus features."}
              {state.profile ? ` · ${state.profile.course} · ${state.profile.year}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <VerificationBadge status={currentVerification as any} />
          {currentVerification !== "verified" ? (
            <Link
              to="/verify-college"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Verify now →
            </Link>
          ) : null}
        </div>
      </Card>

      {/* Quick links */}
      <nav
        aria-label="Quick links"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {QUICK_LINKS.map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-soft transition-shadow hover:shadow-card"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <q.icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="text-xs font-semibold text-foreground">{q.label}</span>
          </Link>
        ))}
      </nav>

      {/* 4-Card Metric Strip */}
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link
          to="/student/applications"
          className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:shadow-card hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Applications</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <FileText className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{appCount}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
            <span>View active applications</span>
            <ArrowRight className="h-3 w-3" aria-hidden />
          </p>
        </Link>

        <Link
          to="/student/saved"
          className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:shadow-card hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Saved Items</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Bookmark className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{totalSaved}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
            <span>{state.savedListings.length} listings, {state.savedOpportunities.length} jobs</span>
            <ArrowRight className="h-3 w-3" aria-hidden />
          </p>
        </Link>

        <a
          href="/student/marketplace?view=my"
          className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:shadow-card hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">My Listings</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Store className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{myListingCount}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
            <span>Manage posted items</span>
            <ArrowRight className="h-3 w-3" aria-hidden />
          </p>
        </a>

        <Link
          to="/student/profile"
          className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:shadow-card hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Profile Strength</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-2xl font-bold text-foreground">{profileCompletion}%</p>
            <span className="text-xs text-muted-foreground">
              {profileCompletion >= 80 ? "Strong" : "Incomplete"}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full bg-primary transition-all duration-500 rounded-full"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
        </Link>
      </section>

      {/* Promo banner */}
      <div className="relative overflow-hidden rounded-3xl shadow-card">
        <img
          src={campusBanner}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4 bg-foreground/25 p-6 sm:p-8">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white/80">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Campus spotlight
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              Placement season is on — is your resume ready?
            </h2>
            <p className="mt-1 max-w-lg text-sm text-white/85">
              Upload your resume once and apply to every opportunity in a single tap.
            </p>
          </div>
          <Link
            to="/student/resume"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-primary shadow-lg hover:opacity-90"
          >
            Upload resume <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>

      {/* Recommended products */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Recommended products</h2>
          <Link
            to="/student/marketplace"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Browse marketplace <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedListings.map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              saved={state.savedListings.includes(l.id)}
              onToggleSave={async () => {
                const saved = await toggleSaveListing(l.id);
                toast.success(saved ? "Saved." : "Removed from saved.");
              }}
            />
          ))}
        </div>
      </section>

      {/* Recommended opportunities */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">
            Recommended internships &amp; jobs
          </h2>
          <Link
            to="/student/opportunities"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            All opportunities <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedOpps.map((o) => (
            <OpportunityCard
              key={o.id}
              opportunity={o}
              saved={state.savedOpportunities.includes(o.id)}
              onToggleSave={async () => {
                const saved = await toggleSaveOpportunity(o.id);
                toast.success(saved ? "Saved opportunity." : "Removed from saved.");
              }}
            />
          ))}
        </div>
      </section>

      {/* Activity + notifications */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="rounded-xl bg-secondary px-4 py-6 text-center text-sm text-muted-foreground">
              No activity yet — list an item or save an opportunity to get started.
            </p>
          ) : (
            <ul className="space-y-3">
              {activity.map((a, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <a.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-foreground">{a.text}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock3 className="h-3 w-3" aria-hidden /> {formatDate(a.at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
            <Link
              to="/student/notifications"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          {unread.length === 0 ? (
            <p className="rounded-xl bg-secondary px-4 py-6 text-center text-sm text-muted-foreground">
              You're all caught up.
            </p>
          ) : (
            <ul className="space-y-3">
              {unread.slice(0, 3).map((n) => (
                <li
                  key={n.id}
                  className="flex items-start gap-3 rounded-xl bg-secondary/60 p-3 text-sm"
                >
                  <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Trust footer */}
      <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
        Connected to live Kampnexa campus backend services.
      </p>
    </div>
  );
}
