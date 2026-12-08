import { Link } from "@tanstack/react-router";
import { Heart, MapPin, Clock3, Wallet } from "lucide-react";
import type { Opportunity } from "@/data/types";
import { opportunityTypeLabel } from "@/data/types";
import { formatCompactINR, formatDate, daysUntil } from "@/utils/format";
import { Badge } from "@/components/ui/kampnexa-badge";
import { CompanyLogo } from "@/components/CompanyLogo";
import { cn } from "@/lib/utils";

function compensation(o: Opportunity): string | null {
  if (o.prizePool) return o.prizePool;
  if (o.stipendMin != null) {
    return o.stipendMax && o.stipendMax !== o.stipendMin
      ? `${formatCompactINR(o.stipendMin)}/mo – ${formatCompactINR(o.stipendMax)}/mo`
      : `${formatINRmo(o.stipendMin)}`;
  }
  if (o.salaryMin != null) {
    return o.salaryMax && o.salaryMax !== o.salaryMin
      ? `${formatCompactINR(o.salaryMin)} – ${formatCompactINR(o.salaryMax)}`
      : `${formatCompactINR(o.salaryMin)}`;
  }
  return null;
}

function formatINRmo(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN").format(amount)}/month`;
}

export function OpportunityCard({
  opportunity,
  saved,
  onToggleSave,
  applied,
}: {
  opportunity: Opportunity;
  saved: boolean;
  onToggleSave: () => void;
  applied?: boolean;
}) {
  const pay = compensation(opportunity);
  const deadlineDays = opportunity.deadline ? daysUntil(opportunity.deadline) : null;

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-card">
      <div className="flex items-start gap-3">
        <CompanyLogo
          company={opportunity.company}
          logoUrl={opportunity.companyLogoUrl}
          className="h-11 w-11 text-sm"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">
            <Link
              to="/student/opportunities/$opportunityId"
              params={{ opportunityId: opportunity.id }}
              className="hover:text-primary"
            >
              {opportunity.title}
            </Link>
          </h3>
          <p className="truncate text-xs text-muted-foreground">{opportunity.company}</p>
        </div>
        <button
          onClick={onToggleSave}
          aria-label={
            saved ? `Remove ${opportunity.title} from saved` : `Save ${opportunity.title}`
          }
          aria-pressed={saved}
          className={cn(
            "rounded-full p-2 transition-colors",
            saved
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone="primary">{opportunityTypeLabel(opportunity.type)}</Badge>
        <Badge tone="outline" className="capitalize">
          {opportunity.workMode}
        </Badge>
        {opportunity.verifiedEmployer ? (
          <Badge tone="success">
            <span aria-hidden>✓</span> Verified employer
          </Badge>
        ) : (
          <Badge tone="warning">Unverified</Badge>
        )}
        {opportunity.applyMode === "external" ? (
          <Badge tone="outline">Apply on company site</Badge>
        ) : null}
      </div>

      {opportunity.description ? (
        <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{opportunity.description}</p>
      ) : null}

      {opportunity.skills.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {opportunity.skills.slice(0, 4).map((s) => (
            <span
              key={s}
              className="rounded-md bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground"
            >
              {s}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {opportunity.location || (opportunity.workMode === "remote" ? "Remote" : "Location TBD")}
        </span>
        {pay ? (
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <Wallet className="h-3.5 w-3.5" aria-hidden />
            {pay}
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span
          className={cn(
            "inline-flex items-center gap-1",
            deadlineDays != null && deadlineDays < 7
              ? "font-medium text-destructive"
              : "text-muted-foreground",
          )}
        >
          <Clock3 className="h-3.5 w-3.5" aria-hidden />
          {deadlineDays == null
            ? "Rolling applications"
            : deadlineDays >= 0
              ? `Apply by ${formatDate(opportunity.deadline)}`
              : `Closed on ${formatDate(opportunity.deadline)}`}
        </span>
        <Link
          to="/student/opportunities/$opportunityId"
          params={{ opportunityId: opportunity.id }}
          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
        >
          {applied ? "Applied ✓ · View" : "View details"}
        </Link>
      </div>
    </article>
  );
}
