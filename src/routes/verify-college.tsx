import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Clock3, CircleCheck, CircleX } from "lucide-react";
import { AuthLayout, type FlowStep } from "@/components/layout/AuthLayout";
import { CollegeSelector } from "@/components/CollegeSelector";
import { Button } from "@/components/ui/kampnexa-button";
import { VerificationBadge } from "@/components/StatusBadges";
import { collegeById } from "@/data/colleges";
import { requestCollegeVerification, simulateVerificationDecision } from "@/services/authService";
import { useKampnexa } from "@/hooks/useKampnexa";

export const Route = createFileRoute("/verify-college")({
  head: () => ({
    meta: [
      { title: "Verify your college — Kampnexa" },
      {
        name: "description",
        content: "Select your college and verify your student affiliation on Kampnexa.",
      },
      { property: "og:title", content: "Verify your college — Kampnexa" },
      {
        property: "og:description",
        content: "Select your college and verify your student affiliation on Kampnexa.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: VerifyCollegePage,
});

function VerifyCollegePage() {
  const navigate = useNavigate();
  const state = useKampnexa();
  const [sel, setSel] = useState({ state: "", city: "", collegeId: state.collegeId ?? "" });
  const [errors, setErrors] = useState<{ state?: string; city?: string; collegeId?: string }>({});

  const steps: FlowStep[] = [
    { key: "account", label: "Account", done: true, current: false },
    {
      key: "verify",
      label: "Verify college",
      done: state.verification === "verified",
      current: state.verification !== "verified",
    },
    { key: "profile", label: "Profile", done: false, current: false },
  ];

  const submit = () => {
    const errs: typeof errors = {};
    if (!sel.state) errs.state = "Select your state.";
    if (!sel.city) errs.city = "Select your city.";
    if (!sel.collegeId) errs.collegeId = "Select your college.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    requestCollegeVerification(sel.collegeId);
    toast.info("Verification request submitted (demo) — status is now Pending.");
  };

  const college = sel.collegeId ? collegeById(sel.collegeId) : null;

  return (
    <AuthLayout
      title="Verify your college"
      subtitle="Verification keeps the marketplace and employer network trustworthy."
      steps={steps}
      footer={null}
    >
      <div className="space-y-5">
        {state.verification === "pending" ? (
          <PendingCard
            collegeName={collegeById(state.collegeId ?? "")?.name ?? "your college"}
            onSimulate={(outcome) => {
              simulateVerificationDecision(outcome);
              if (outcome === "verified") {
                toast.success("Demo verification passed. Complete your profile next.");
              } else {
                toast.error(
                  "Demo verification rejected — in production you would get an email with next steps.",
                );
              }
            }}
            onContinue={() => navigate({ to: "/complete-profile" })}
          />
        ) : state.verification === "verified" ? (
          <div className="rounded-xl border border-border bg-success/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <CircleCheck className="h-5 w-5 text-success" aria-hidden /> Your college is verified.
            </p>
            <p className="mt-1 text-muted-foreground">
              You're ready to complete your student profile.
            </p>
            <Button className="mt-4 w-full" onClick={() => navigate({ to: "/complete-profile" })}>
              Complete profile →
            </Button>
          </div>
        ) : state.verification === "rejected" ? (
          <div className="rounded-xl border border-border bg-destructive/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <CircleX className="h-5 w-5 text-destructive" aria-hidden /> Verification was
              rejected.
            </p>
            <p className="mt-1 text-muted-foreground">
              In production you would receive the reason and be able to re-submit proof. This is a
              demo — you can select your college again to restart the flow.
            </p>
            <Button
              variant="outline"
              className="mt-4 w-full"
              onClick={() => navigate({ to: "/signup" })}
            >
              Restart signup
            </Button>
          </div>
        ) : (
          <>
            <CollegeSelector
              state={sel.state}
              city={sel.city}
              collegeId={sel.collegeId}
              onChange={setSel}
              errors={errors}
            />
            {college ? (
              <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-secondary-foreground">
                Selected: <strong>{college.name}</strong>, {college.city}, {college.state}.
                Selecting a college does not verify you — a verification check must still pass.
              </p>
            ) : null}
            <Button className="w-full" onClick={submit}>
              Submit for verification
            </Button>
          </>
        )}
        {state.verification === "pending" ? null : state.verification ? (
          <VerificationBadge status={state.verification} />
        ) : null}
      </div>
    </AuthLayout>
  );
}

function PendingCard({
  collegeName,
  onSimulate,
  onContinue,
}: {
  collegeName: string;
  onSimulate: (outcome: "verified" | "rejected") => void;
  onContinue: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-warning/10 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium text-foreground">
          <Clock3 className="h-5 w-5 text-warning" aria-hidden /> Verification pending
        </p>
        <p className="mt-1 text-muted-foreground">
          Your request for <strong>{collegeName}</strong> is in review. In production this would be
          checked against your college email domain or an uploaded ID.
        </p>
      </div>
      <div className="rounded-xl border border-dashed border-border bg-secondary/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Demo control
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          No verification provider is connected in this prototype. Use these buttons to simulate the
          verifier's decision — this is clearly a simulation, not real verification.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => onSimulate("verified")}>
            Simulate: Verified
          </Button>
          <Button size="sm" variant="outline" onClick={() => onSimulate("rejected")}>
            Simulate: Rejected
          </Button>
        </div>
      </div>
      <Button variant="ghost" className="w-full" onClick={onContinue}>
        Skip for now — complete profile later →
      </Button>
    </div>
  );
}
