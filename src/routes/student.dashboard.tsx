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
  Clock3,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageContainer";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { ApplicationStatusBadge, VerificationBadge } from "@/components/StatusBadges";
import { Card } from "@/components/ui/kampnexa-badge";
import { CardSkeletonGrid } from "@/components/ui/kampnexa-skeleton";
import {
  getProducts,
  getMyProducts,
  getSavedProducts,
  toggleSaveProduct,
} from "@/services/marketplaceService";
import {
  getOpportunities,
  getMyApplications,
  getSavedOpportunities,
  toggleSaveOpportunity,
} from "@/services/opportunityService";
import { getStudentProfile } from "@/services/profileService";
import { getResume } from "@/services/resumeService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { errorMessage } from "@/lib/apiClient";
import type { Listing, Opportunity } from "@/data/types";
import type { BackendApplicationItem } from "@/types/opportunity";
import { collegeShortName, initialsOf, timeAgo } from "@/utils/format";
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

interface DashboardData {
  listings: Listing[];
  opportunities: Opportunity[];
  applications: BackendApplicationItem[];
  /** Counts are undefined when their request failed, so the UI shows "–" rather than a false 0. */
  applicationCount: number | undefined;
  myListingCount: number | undefined;
  savedListingCount: number | undefined;
  savedOpportunityCount: number | undefined;
  profileCompletion: number | undefined;
  failed: { listings: boolean; opportunities: boolean; applications: boolean };
}

const LOAD_FAILED = "Couldn't load this right now. Refresh the page to try again.";

function settled<T>(r: PromiseSettledResult<T>): T | null {
  return r.status === "fulfilled" ? r.value : null;
}

function DashboardPage() {
  const state = useKampnexa();
  const college = state.college;
  const name = state.profile?.fullName || state.user?.name || "Student";
  const verification = state.verification ?? "unverified";
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getProducts({
        sort: "newest",
        pageSize: 3,
        collegeId: state.collegeId ?? undefined,
        excludeOwn: true,
      }),
      getOpportunities({ sort: "newest", page_size: 3 }),
      getMyApplications(),
      getStudentProfile(),
      getMyProducts(),
      getSavedProducts(),
      getSavedOpportunities(),
      getResume(),
    ]).then(([prod, opp, apps, profile, mine, savedProd, savedOpp]) => {
      if (!active) return;
      const appPage = settled(apps);
      setData({
        listings: (settled(prod)?.items ?? []).filter((l) => !l.isOwner).slice(0, 3),
        opportunities: settled(opp)?.items ?? [],
        applications: appPage?.results.slice(0, 4) ?? [],
        applicationCount: appPage?.count,
        myListingCount: settled(mine)?.total,
        savedListingCount: settled(savedProd)?.total,
        savedOpportunityCount: settled(savedOpp)?.length,
        profileCompletion: settled(profile)?.profile_completion_percentage,
        failed: {
          listings: prod.status === "rejected",
          opportunities: opp.status === "rejected",
          applications: apps.status === "rejected",
        },
      });
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleListing = async (id: string) => {
    try {
      const saved = await toggleSaveProduct(id);
      setData((d) =>
        d
          ? {
              ...d,
              listings: d.listings.map((l) => (l.id === id ? { ...l, isSaved: saved } : l)),
              savedListingCount:
                d.savedListingCount === undefined
                  ? undefined
                  : Math.max(0, d.savedListingCount + (saved ? 1 : -1)),
            }
          : d,
      );
      toast.success(saved ? "Saved." : "Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const toggleOpp = async (id: string) => {
    try {
      const saved = await toggleSaveOpportunity(id);
      setData((d) =>
        d
          ? {
              ...d,
              opportunities: d.opportunities.map((o) =>
                o.id === id ? { ...o, isSaved: saved } : o,
              ),
              savedOpportunityCount:
                d.savedOpportunityCount === undefined
                  ? undefined
                  : Math.max(0, d.savedOpportunityCount + (saved ? 1 : -1)),
            }
          : d,
      );
      toast.success(saved ? "Saved opportunity." : "Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const unread = state.notifications.filter((n) => !n.read);
  const profileCompletion = data?.profileCompletion ?? 0;
  const profileKnown = data?.profileCompletion !== undefined;
  const totalSaved =
    data?.savedListingCount === undefined || data?.savedOpportunityCount === undefined
      ? undefined
      : data.savedListingCount + data.savedOpportunityCount;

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

      {verification !== "verified" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground">
          <div className="flex items-center gap-2.5">
            <Clock3 className="h-5 w-5 shrink-0 text-warning" aria-hidden />
            <span>
              {verification === "pending"
                ? "Your college verification is pending review. Verifying with an email code is instant."
                : "Verify your college to sell on the marketplace and build trust with buyers and employers."}
            </span>
          </div>
          <Link
            to="/verify-college"
            className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Verify college now →
          </Link>
        </div>
      ) : null}

      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <span className="gradient-primary flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-bold text-primary-foreground">
            {initialsOf(name)}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {college
                ? collegeShortName(college.name, college.short_name)
                : "No college selected yet"}
            </p>
            <p className="text-xs text-muted-foreground">
              {college
                ? `${college.city}, ${college.state}`
                : "Select your college to unlock campus features."}
              {state.profile?.course ? ` · ${state.profile.course}` : ""}
            </p>
          </div>
        </div>
        <VerificationBadge status={verification} />
      </Card>

      <nav
        aria-label="Quick links"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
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

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricLink
          to="/student/applications"
          label="Applications"
          icon={FileText}
          value={data?.applicationCount}
          hint="Track your applications"
        />
        <MetricLink
          to="/student/saved"
          label="Saved items"
          icon={Bookmark}
          value={totalSaved}
          hint={
            !data
              ? "Loading…"
              : totalSaved === undefined
                ? "Couldn't load saved items"
                : `${data.savedListingCount} listings, ${data.savedOpportunityCount} opportunities`
          }
        />
        <MetricLink
          to="/student/marketplace"
          search={{ view: "my" }}
          label="My listings"
          icon={Store}
          value={data?.myListingCount}
          hint="Manage posted items"
        />
        <Link
          to="/student/profile"
          className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:border-primary/40 hover:shadow-card"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Profile strength</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-2xl font-bold text-foreground">
              {profileKnown ? `${profileCompletion}%` : "–"}
            </p>
            <span className="text-xs text-muted-foreground">
              {!profileKnown ? "" : profileCompletion >= 80 ? "Strong" : "Incomplete"}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
        </Link>
      </section>

      {data && !state.resume ? (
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
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Get ready to apply
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                Upload your resume
              </h2>
              <p className="mt-1 max-w-lg text-sm text-white/85">
                Upload it once and apply to opportunities in a single tap.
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
      ) : null}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">
            {college
              ? `New on ${collegeShortName(college.name, college.short_name)}`
              : "New on the marketplace"}
          </h2>
          <Link
            to="/student/marketplace"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Browse marketplace <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {!data ? (
          <CardSkeletonGrid count={3} />
        ) : data.failed.listings ? (
          <EmptyRow text={LOAD_FAILED} />
        ) : data.listings.length === 0 ? (
          <EmptyRow
            text="No new listings yet. Have something to sell?"
            to="/student/sell"
            action="Post a listing"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.listings.map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                saved={l.isSaved}
                onToggleSave={() => toggleListing(l.id)}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Latest internships &amp; jobs</h2>
          <Link
            to="/student/opportunities"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            All opportunities <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {!data ? (
          <CardSkeletonGrid count={3} />
        ) : data.failed.opportunities ? (
          <EmptyRow text={LOAD_FAILED} />
        ) : data.opportunities.length === 0 ? (
          <EmptyRow text="No open opportunities right now. Check back soon." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.opportunities.map((o) => (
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
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Recent applications</h2>
            <Link
              to="/student/applications"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          {!data || data.applications.length === 0 ? (
            <p className="rounded-xl bg-secondary px-4 py-6 text-center text-sm text-muted-foreground">
              {!data
                ? "Loading…"
                : data.failed.applications
                  ? LOAD_FAILED
                  : "You haven't applied to anything yet."}
            </p>
          ) : (
            <ul className="space-y-3">
              {data.applications.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                  <Link
                    to="/student/opportunities/$opportunityId"
                    params={{ opportunityId: a.opportunity.id }}
                    className="min-w-0 hover:underline"
                  >
                    <p className="truncate font-medium text-foreground">{a.opportunity.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.opportunity.company} · applied {timeAgo(a.applied_at)}
                    </p>
                  </Link>
                  <ApplicationStatusBadge status={a.status} />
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
    </div>
  );
}

function MetricLink({
  to,
  search,
  label,
  icon: Icon,
  value,
  hint,
}: {
  to: string;
  search?: Record<string, string>;
  label: string;
  icon: typeof FileText;
  value: number | undefined;
  hint: string;
}) {
  return (
    <Link
      to={to}
      search={search}
      className="group rounded-2xl border border-border bg-card p-4 shadow-soft transition-all hover:border-primary/40 hover:shadow-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold text-foreground">{value ?? "–"}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
        <span className="truncate">{hint}</span>
        <ArrowRight className="h-3 w-3 shrink-0" aria-hidden />
      </p>
    </Link>
  );
}

function EmptyRow({ text, to, action }: { text: string; to?: string; action?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
      {text}
      {to && action ? (
        <>
          {" "}
          <Link to={to} className="font-semibold text-primary hover:underline">
            {action}
          </Link>
        </>
      ) : null}
    </div>
  );
}
