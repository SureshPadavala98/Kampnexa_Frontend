import { createFileRoute, Link } from "@tanstack/react-router";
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
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { ListingCard } from "@/components/ListingCard";
import { OpportunityCard } from "@/components/OpportunityCard";
import { VerificationBadge } from "@/components/StatusBadges";
import { Card } from "@/components/ui/kampnexa-badge";
import { collegeById, collegeShortName } from "@/data/colleges";
import { queryListings, toggleSaveListing } from "@/services/marketplaceService";
import { queryOpportunities, toggleSaveOpportunity } from "@/services/opportunityService";
import { useKampnexa } from "@/hooks/useKampnexa";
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
] as const;

function DashboardPage() {
  const state = useKampnexa();
  const college = state.collegeId ? collegeById(state.collegeId) : null;
  const name = state.profile?.fullName || state.user?.name || "Student";

  const recommendedListings = queryListings({ sort: "newest", pageSize: 3 });
  const recommendedOpps = queryOpportunities({ sort: "newest" }).slice(0, 3);
  const recentApps = state.applications.slice(0, 3);
  const unread = state.notifications.filter((n) => !n.read);

  const activity: { icon: typeof CircleCheck; text: string; at: string }[] = [
    ...recentApps.map((a) => ({
      icon: FileText,
      text: `Application ${statusLabel(a.status)} — opportunity ${a.opportunityId}`,
      at: a.appliedAt,
    })),
    ...state.myListings.map((l) => ({
      icon: Store,
      text: `You listed “${l.title}”`,
      at: l.postedAt,
    })),
    ...state.savedListings
      .slice(0, 2)
      .map((id) => ({ icon: Bookmark, text: `You saved a listing (${id})`, at: "2026-10-20" })),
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
          <VerificationBadge status={state.verification} />
          {state.verification !== "verified" ? (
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
          {recommendedListings.items.map((l) => (
            <ListingCard
              key={l.id}
              listing={l}
              saved={state.savedListings.includes(l.id)}
              onToggleSave={() => {
                const saved = toggleSaveListing(l.id);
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
              onToggleSave={() => {
                const saved = toggleSaveOpportunity(o.id);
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
        Dashboard data in this prototype is stored locally on your device only.
      </p>
    </div>
  );
}
