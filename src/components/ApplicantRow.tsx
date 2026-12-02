import { Link } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { Card } from "@/components/ui/kampnexa-badge";
import { ApplicationStatusBadge } from "@/components/StatusBadges";
import type { EmployerApplication } from "@/services/employerService";
import { collegeShortName, initialsOf, timeAgo } from "@/utils/format";

/** One applicant in an employer list; links to the application review page. */
export function ApplicantRow({
  application,
  showOpportunity = true,
}: {
  application: EmployerApplication;
  showOpportunity?: boolean;
}) {
  const a = application.applicant;
  const college = a.college ? collegeShortName(a.college.name, a.college.short_name) : null;
  return (
    <Link
      to="/employer/applications/$applicationId"
      params={{ applicationId: application.id }}
      className="block"
    >
      <Card className="flex flex-wrap items-center gap-4 p-4 transition-shadow hover:shadow-card">
        <span className="gradient-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
          {initialsOf(a.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-foreground">
            {a.name}
            {a.is_college_verified ? (
              <span title="College verified">
                <BadgeCheck className="h-4 w-4 text-success" aria-hidden />
              </span>
            ) : null}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {[college, a.course, showOpportunity ? application.opportunity.title : null]
              .filter(Boolean)
              .join(" · ")}
            {" · applied "}
            {timeAgo(application.applied_at)}
          </p>
          {a.skills.length ? (
            <p className="mt-1 truncate text-[11px] text-muted-foreground">
              {a.skills.slice(0, 6).join(", ")}
            </p>
          ) : null}
        </div>
        <ApplicationStatusBadge status={application.status} />
      </Card>
    </Link>
  );
}
