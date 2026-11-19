import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Clock3, CircleCheck, CircleX, Loader2 } from "lucide-react";
import { AuthLayout, type FlowStep } from "@/components/layout/AuthLayout";
import { CollegeSelector } from "@/components/CollegeSelector";
import { Button } from "@/components/ui/kampnexa-button";
import { VerificationBadge } from "@/components/StatusBadges";
import { getStudentProfile, submitCollegeVerification } from "@/services/profileService";
import type { StudentProfileData } from "@/types/student";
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
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sel, setSel] = useState({
    state: "",
    city: "",
    collegeId: state.collegeId ?? "",
  });
  const [errors, setErrors] = useState<{ state?: string; city?: string; collegeId?: string }>({});

  useEffect(() => {
    let mounted = true;
    getStudentProfile()
      .then((p) => {
        if (mounted) {
          setProfile(p);
          if (p.college) {
            setSel({
              state: p.college.state,
              city: p.college.city,
              collegeId: p.college.id,
            });
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const verificationStatus = profile?.college_verification_status || state.verification;

  const steps: FlowStep[] = [
    { key: "account", label: "Account", done: true, current: false },
    {
      key: "verify",
      label: "Verify college",
      done: verificationStatus === "verified",
      current: verificationStatus !== "verified",
    },
    { key: "profile", label: "Profile", done: false, current: false },
  ];

  const submit = async () => {
    const errs: typeof errors = {};
    if (!sel.state) errs.state = "Select your state.";
    if (!sel.city) errs.city = "Select your city.";
    if (!sel.collegeId) errs.collegeId = "Select your college.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitCollegeVerification(sel.collegeId);
      toast.success("Verification request submitted successfully.");
      const updatedProfile = await getStudentProfile();
      setProfile(updatedProfile);
    } catch {
      toast.error("Failed to submit verification request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthLayout
        title="Verify your college"
        subtitle="Verification keeps the marketplace and employer network trustworthy."
        steps={steps}
        footer={null}
      >
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AuthLayout>
    );
  }

  const collegeName = profile?.college?.name || "your selected college";

  return (
    <AuthLayout
      title="Verify your college"
      subtitle="Verification keeps the marketplace and employer network trustworthy."
      steps={steps}
      footer={null}
    >
      <div className="space-y-5">
        {verificationStatus === "pending" ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">
              <p className="flex items-center gap-2 font-medium text-foreground">
                <Clock3 className="h-5 w-5 text-warning" aria-hidden /> Verification pending
              </p>
              <p className="mt-1 text-muted-foreground">
                Your verification request for <strong>{collegeName}</strong> has been submitted.
                Campus moderators review affiliations regularly.
              </p>
            </div>
            <Button
              className="w-full justify-center"
              onClick={() => navigate({ to: "/complete-profile" })}
            >
              Continue to profile setup →
            </Button>
          </div>
        ) : verificationStatus === "verified" ? (
          <div className="space-y-4 rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <CircleCheck className="h-5 w-5 text-success" aria-hidden /> Your college is verified.
            </p>
            <p className="mt-1 text-muted-foreground">
              You are officially verified under <strong>{collegeName}</strong>. You can now complete
              your student profile.
            </p>
            <Button className="w-full" onClick={() => navigate({ to: "/complete-profile" })}>
              Complete profile →
            </Button>
          </div>
        ) : verificationStatus === "rejected" ? (
          <div className="space-y-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-foreground">
              <CircleX className="h-5 w-5 text-destructive" aria-hidden /> Verification was
              rejected.
            </p>
            <p className="mt-1 text-muted-foreground">
              Your college verification request could not be confirmed. Please select your
              institution again or contact campus support.
            </p>
            <div className="pt-2">
              <CollegeSelector
                state={sel.state}
                city={sel.city}
                collegeId={sel.collegeId}
                onChange={setSel}
                errors={errors}
              />
              <Button className="mt-4 w-full" onClick={submit} disabled={submitting}>
                {submitting ? "Submitting..." : "Re-submit verification"}
              </Button>
            </div>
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
            <Button className="w-full justify-center" onClick={submit} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit for verification"
              )}
            </Button>
          </>
        )}

        {verificationStatus ? (
          <div className="pt-2">
            <VerificationBadge status={verificationStatus} />
          </div>
        ) : null}
      </div>
    </AuthLayout>
  );
}
