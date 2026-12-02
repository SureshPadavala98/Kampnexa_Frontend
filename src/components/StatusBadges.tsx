import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { ApplicationStatus } from "@/data/types";
import { statusLabel } from "@/data/types";
import type { VerificationStatus } from "@/services/store";
import { Badge } from "@/components/ui/kampnexa-badge";

const APP_TONES: Record<
  ApplicationStatus,
  "primary" | "warning" | "success" | "danger" | "neutral"
> = {
  applied: "primary",
  "under-review": "warning",
  interview: "warning",
  offered: "success",
  rejected: "danger",
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={APP_TONES[status]}>{statusLabel(status)}</Badge>;
}

export function VerificationBadge({ status }: { status: VerificationStatus | null }) {
  if (status === "verified") return <Badge tone="success">✓ College verified</Badge>;
  if (status === "pending") return <Badge tone="warning">Verification pending</Badge>;
  if (status === "rejected") return <Badge tone="danger">Verification rejected</Badge>;
  return <Badge tone="neutral">Not verified</Badge>;
}

export function SafetyNotice({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className ?? "rounded-2xl border border-border bg-secondary/60 p-4"}>
      <p className="flex items-start gap-2 text-xs text-secondary-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
        <span>
          {children ??
            "Meet in public campus spaces, inspect items before paying and never share OTPs or full bank details. Report anything suspicious."}
        </span>
      </p>
    </div>
  );
}

export function DemoNote({ children }: { children?: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl bg-warning/10 px-4 py-3 text-xs text-foreground">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
      <span>
        {children ??
          "Prototype mode: this action is simulated on your device. Nothing is sent to a real server."}
      </span>
    </p>
  );
}

/** Employer-facing status of a posted opportunity (active past its deadline shows as expired). */
export function OpportunityStatusBadge({
  opportunity,
}: {
  opportunity: { status: string; deadline: string | null };
}) {
  const today = new Date().toISOString().slice(0, 10);
  const expired =
    opportunity.status === "expired" ||
    (opportunity.status === "active" && !!opportunity.deadline && opportunity.deadline < today);
  if (expired) return <Badge tone="neutral">Expired</Badge>;
  if (opportunity.status === "active") return <Badge tone="success">Active</Badge>;
  if (opportunity.status === "draft") return <Badge tone="warning">Draft</Badge>;
  return <Badge tone="neutral">Closed</Badge>;
}
