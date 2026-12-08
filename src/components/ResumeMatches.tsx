import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/kampnexa-badge";
import { Skeleton } from "@/components/ui/kampnexa-skeleton";
import { CompanyLogo } from "@/components/CompanyLogo";
import { opportunityTypeLabel } from "@/data/types";
import { getResumeMatches, type ResumeMatches as Matches } from "@/services/opportunityService";
import { cn } from "@/lib/utils";

function tone(pct: number): string {
  if (pct >= 75) return "text-emerald-600 dark:text-emerald-400";
  if (pct >= 40) return "text-primary";
  return "text-muted-foreground";
}

/**
 * Open opportunities ranked by how well they match the student's resume and profile
 * skills. `refreshKey` changes whenever the resume is uploaded or removed.
 */
export function ResumeMatches({ refreshKey }: { refreshKey: string }) {
  const [data, setData] = useState<Matches | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setData(null);
    setFailed(false);
    getResumeMatches(20)
      .then((res) => active && setData(res))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <Card className="p-6">
      <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden /> Jobs matching your resume
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        We compare each opening's required skills with your resume and profile skills.
      </p>

      {failed ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Couldn't load your matches right now. Refresh the page to try again.
        </p>
      ) : !data ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : !data.hasResume ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Upload your resume above to see which open jobs fit you best.
        </p>
      ) : (
        <>
          {data.detectedSkills.length ? (
            <div className="mt-4">
              <p className="text-xs font-medium text-foreground">Skills found in your resume</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {data.detectedSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ) : !data.resumeReadable ? (
            <p className="mt-4 rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">
              We couldn't read text from this file (scanned PDFs are images). Matches use your
              profile skills instead; uploading a text-based PDF or DOCX gives better results.
            </p>
          ) : null}

          {data.items.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No open jobs match your skills yet. Add more skills to your profile or check back
              soon.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {data.items.map(({ opportunity: o, percentage, matchedSkills, missingSkills }) => (
                <li key={o.id} className="py-3">
                  <Link
                    to="/student/opportunities/$opportunityId"
                    params={{ opportunityId: o.id }}
                    className="flex items-start gap-3 rounded-xl hover:bg-secondary/40"
                  >
                    <CompanyLogo
                      company={o.company}
                      logoUrl={o.companyLogoUrl}
                      className="h-10 w-10 text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {o.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {o.company} · {opportunityTypeLabel(o.type)}
                            {o.applyMode === "external" ? " · Apply on company site" : ""}
                          </p>
                        </div>
                        <span className={cn("font-display text-base font-bold", tone(percentage))}>
                          {percentage}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="gradient-primary h-full rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      {matchedSkills.length ? (
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          Matches: {matchedSkills.join(", ")}
                          {missingSkills.length ? ` · Missing: ${missingSkills.join(", ")}` : ""}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
