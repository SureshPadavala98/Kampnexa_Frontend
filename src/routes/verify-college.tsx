import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, CheckCircle2, ArrowRight } from "lucide-react";
import { AuthLayout, type FlowStep } from "@/components/layout/AuthLayout";
import { CollegeSelector } from "@/components/CollegeSelector";
import { Button } from "@/components/ui/kampnexa-button";
import { VerificationBadge } from "@/components/StatusBadges";
import { getStudentProfile, submitCollegeVerification } from "@/services/profileService";
import type { College, StudentProfileData } from "@/types/student";
import { useKampnexa } from "@/hooks/useKampnexa";
import { useRequireStudent } from "@/hooks/useRequireStudent";
import { errorMessage } from "@/lib/apiClient";
import { NOINDEX } from "@/lib/seo";

export const Route = createFileRoute("/verify-college")({
  head: () => ({
    meta: [
      { title: "Select your college — Kampnexa" },
      NOINDEX,
      {
        name: "description",
        content: "Select your college to complete your student onboarding on Kampnexa.",
      },
      { property: "og:title", content: "Select your college — Kampnexa" },
      {
        property: "og:description",
        content: "Select your college to complete your student onboarding on Kampnexa.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: VerifyCollegePage,
});

function VerifyCollegePage() {
  const navigate = useNavigate();
  const state = useKampnexa();
  const allowed = useRequireStudent();
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [, setColleges] = useState<College[]>([]);
  const [changingCollege, setChangingCollege] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [sel, setSel] = useState({
    state: "",
    city: "",
    collegeId: state.collegeId ?? "",
  });

  const [errors, setErrors] = useState<{
    state?: string;
    city?: string;
    collegeId?: string;
  }>({});

  useEffect(() => {
    if (!allowed) return;
    let mounted = true;
    getStudentProfile()
      .then((p) => {
        if (!mounted) return;
        setProfile(p);
        if (p.college) {
          setSel({
            state: p.college.state,
            city: p.college.city,
            collegeId: p.college.id,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [allowed]);

  const rawStatus = profile?.college_verification_status || state.verification;
  const hasCollege = !!(profile?.college?.id || sel.collegeId);
  const verificationStatus: "unverified" | "pending" | "verified" | "rejected" =
    !hasCollege || !rawStatus ? "unverified" : rawStatus;

  const isVerified = verificationStatus === "verified" && !!profile?.college && !changingCollege;

  const steps: FlowStep[] = [
    { key: "account", label: "Account", done: true, current: false },
    {
      key: "verify",
      label: "Select college",
      done: isVerified,
      current: !isVerified,
    },
    { key: "profile", label: "Profile", done: false, current: false },
  ];

  const handleSaveCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!sel.state) errs.state = "Select your state.";
    if (!sel.city) errs.city = "Select your city.";
    if (!sel.collegeId) errs.collegeId = "Select your college.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      await submitCollegeVerification(sel.collegeId);
      const updatedProfile = await getStudentProfile();
      setProfile(updatedProfile);
      setChangingCollege(false);
      toast.success("College saved!");
      navigate({
        to: updatedProfile.is_profile_completed ? "/student/dashboard" : "/complete-profile",
      });
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save your college. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  if (!allowed || loading) {
    return (
      <AuthLayout
        title="Select your college"
        subtitle="Tell us which campus you belong to so you can browse and sell locally."
        steps={steps}
        footer={null}
      >
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AuthLayout>
    );
  }

  const collegeName = profile?.college?.name || "your institution";

  return (
    <AuthLayout
      title="Select your college"
      subtitle="Choose your campus to unlock your campus marketplace and student features."
      steps={steps}
      footer={null}
    >
      <div className="space-y-6">
        {isVerified ? (
          <div className="space-y-5 rounded-2xl border border-success/30 bg-success/10 p-5 text-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success text-success-foreground">
                <CheckCircle2 className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-foreground">College Saved</p>
                <p className="text-xs text-muted-foreground">
                  You are affiliated with <strong>{collegeName}</strong>.
                </p>
              </div>
            </div>

            <Button
              className="w-full justify-center"
              size="lg"
              onClick={() =>
                navigate({
                  to: profile?.is_profile_completed ? "/student/dashboard" : "/complete-profile",
                })
              }
            >
              {profile?.is_profile_completed ? "Go to dashboard →" : "Continue to profile setup →"}
            </Button>
            <button
              type="button"
              onClick={() => setChangingCollege(true)}
              className="w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              Moved to a different college? Change college
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveCollege} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">Select Institution</label>
              <CollegeSelector
                state={sel.state}
                city={sel.city}
                collegeId={sel.collegeId}
                onChange={(next) => {
                  setSel(next);
                  setErrors({});
                }}
                onCollegesLoaded={setColleges}
                errors={errors}
              />
            </div>

            <Button
              type="submit"
              className="w-full justify-center"
              size="lg"
              disabled={saving || !sel.collegeId}
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving college...
                </>
              ) : (
                <>
                  Save college &amp; continue <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </>
              )}
            </Button>

            {changingCollege ? (
              <button
                type="button"
                onClick={() => setChangingCollege(false)}
                disabled={saving}
                className="w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
              >
                Cancel
              </button>
            ) : null}
          </form>
        )}

        {verificationStatus !== "unverified" ? (
          <div className="pt-2">
            <VerificationBadge status={verificationStatus} />
          </div>
        ) : null}
      </div>
    </AuthLayout>
  );
}
