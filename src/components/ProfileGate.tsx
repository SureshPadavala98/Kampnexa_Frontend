import { Link } from "@tanstack/react-router";
import { UserRoundPen } from "lucide-react";
import type { ProfileGap } from "@/lib/profileGap";

/** Explains that a 100% profile is needed for `action`, lists what is missing and links to the profile. */
export function ProfileGateNotice({ gap, action }: { gap: ProfileGap; action: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4">
      <UserRoundPen className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
      <div className="text-sm">
        <p className="font-semibold text-foreground">
          Complete your profile to {action} ({gap.percentage}% done)
        </p>
        {gap.missing.length ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Still missing: {gap.missing.join(", ")}.
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/student/profile"
            className="inline-flex items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            Complete profile
          </Link>
          {gap.missing.includes("Resume") ? (
            <Link
              to="/student/resume"
              className="inline-flex items-center rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
            >
              Upload resume
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
