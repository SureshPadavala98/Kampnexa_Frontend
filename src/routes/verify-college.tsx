import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Clock3,
  CircleCheck,
  CircleX,
  Loader2,
  Mail,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { AuthLayout, type FlowStep } from "@/components/layout/AuthLayout";
import { CollegeSelector } from "@/components/CollegeSelector";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { VerificationBadge } from "@/components/StatusBadges";
import {
  getStudentProfile,
  sendCollegeVerificationOtp,
  verifyCollegeOtp,
  submitCollegeVerification,
} from "@/services/profileService";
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

  const [sel, setSel] = useState({
    state: "",
    city: "",
    collegeId: state.collegeId ?? "",
  });
  const [collegeEmail, setCollegeEmail] = useState(state.user?.email || "");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const [errors, setErrors] = useState<{
    state?: string;
    city?: string;
    collegeId?: string;
    collegeEmail?: string;
    otp?: string;
  }>({});

  useEffect(() => {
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
        if (p.contact_email || p.email) {
          setCollegeEmail(p.contact_email || p.email || "");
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

  // When college is not yet selected, treat status as unverified
  const rawStatus = profile?.college_verification_status || state.verification;
  const hasCollege = !!(profile?.college?.id || sel.collegeId);
  const verificationStatus: "unverified" | "pending" | "verified" | "rejected" =
    !hasCollege || rawStatus === "unverified" ? "unverified" : (rawStatus as any) || "unverified";

  const isVerified = verificationStatus === "verified" && !!profile?.college;

  const steps: FlowStep[] = [
    { key: "account", label: "Account", done: true, current: false },
    {
      key: "verify",
      label: "Verify college",
      done: isVerified,
      current: !isVerified,
    },
    { key: "profile", label: "Profile", done: false, current: false },
  ];

  const handleSendOtp = async () => {
    const errs: typeof errors = {};
    if (!sel.state) errs.state = "Select your state.";
    if (!sel.city) errs.city = "Select your city.";
    if (!sel.collegeId) errs.collegeId = "Select your college.";

    const emailTrimmed = collegeEmail.trim();
    if (!emailTrimmed) {
      errs.collegeEmail = "Please enter your college email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      errs.collegeEmail = "Enter a valid email address.";
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSendingOtp(true);
    try {
      const res = await sendCollegeVerificationOtp(sel.collegeId, emailTrimmed);
      setOtpSent(true);
      if (res.dev_otp) {
        setDevOtpHint(res.dev_otp);
        toast.success(`Verification code sent! (Dev OTP: ${res.dev_otp})`, {
          duration: 10000,
        });
      } else {
        toast.success(`Verification code sent to ${emailTrimmed}.`);
      }
    } catch {
      toast.error("Failed to send verification code. Please check college selection and email.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const trimmedOtp = otp.trim();
    if (!trimmedOtp || trimmedOtp.length !== 6 || !/^\d{6}$/.test(trimmedOtp)) {
      setErrors((prev) => ({ ...prev, otp: "Enter the 6-digit OTP code." }));
      return;
    }

    setVerifyingOtp(true);
    setErrors((prev) => ({ ...prev, otp: undefined }));

    try {
      const res = await verifyCollegeOtp(sel.collegeId, collegeEmail.trim(), trimmedOtp);
      toast.success(res.message || "College affiliation verified successfully!");
      const updated = await getStudentProfile();
      setProfile(updated);
    } catch {
      setErrors((prev) => ({
        ...prev,
        otp: "Invalid or expired OTP code. Please check or request a new code.",
      }));
      toast.error("Verification failed. Please check the code.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleManualSubmit = async () => {
    const errs: typeof errors = {};
    if (!sel.state) errs.state = "Select your state.";
    if (!sel.city) errs.city = "Select your city.";
    if (!sel.collegeId) errs.collegeId = "Select your college.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setManualSubmitting(true);
    try {
      await submitCollegeVerification(sel.collegeId);
      toast.success("Verification request submitted for admin review.");
      const updatedProfile = await getStudentProfile();
      setProfile(updatedProfile);
    } catch {
      toast.error("Failed to submit verification request. Please try again.");
    } finally {
      setManualSubmitting(false);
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

  const collegeName = profile?.college?.name || "your institution";

  return (
    <AuthLayout
      title="Verify your college"
      subtitle="Verify your college affiliation to unlock your campus marketplace and jobs."
      steps={steps}
      footer={null}
    >
      <div className="space-y-6">
        {/* State: Verified */}
        {isVerified ? (
          <div className="space-y-5 rounded-2xl border border-success/30 bg-success/10 p-5 text-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success text-success-foreground">
                <CheckCircle2 className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-foreground">College Affiliation Verified</p>
                <p className="text-xs text-muted-foreground">
                  You are officially verified under <strong>{collegeName}</strong>.
                </p>
              </div>
            </div>

            <Button
              className="w-full justify-center"
              size="lg"
              onClick={() => navigate({ to: "/complete-profile" })}
            >
              Continue to profile setup →
            </Button>
          </div>
        ) : (
          /* State: Unverified / Needs Email OTP Verification */
          <div className="space-y-5">
            {verificationStatus === "rejected" ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive">
                <CircleX className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>
                  Previous verification request was rejected. Please select your institution and verify
                  via email OTP.
                </span>
              </div>
            ) : null}

            {/* Cascading College Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground">Select Institution</label>
              <CollegeSelector
                state={sel.state}
                city={sel.city}
                collegeId={sel.collegeId}
                onChange={setSel}
                errors={errors}
              />
            </div>

            {/* College Email Input */}
            <Field
              label="College Email Address"
              htmlFor="verify-college-email"
              error={errors.collegeEmail}
              hint="We will send a 6-digit verification code to this institutional address."
              required
            >
              <div className="relative">
                <Input
                  id="verify-college-email"
                  type="email"
                  placeholder="student@college.ac.in"
                  value={collegeEmail}
                  onChange={(e) => {
                    setCollegeEmail(e.target.value);
                    if (errors.collegeEmail) {
                      setErrors((prev) => ({ ...prev, collegeEmail: undefined }));
                    }
                  }}
                  disabled={sendingOtp || isVerified}
                  className="pl-9"
                  required
                />
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </Field>

            {/* Send OTP button */}
            {!otpSent ? (
              <Button
                type="button"
                className="w-full justify-center"
                size="lg"
                onClick={handleSendOtp}
                disabled={sendingOtp || !sel.collegeId || !collegeEmail.trim()}
              >
                {sendingOtp ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending verification code...
                  </>
                ) : (
                  <>
                    <KeyRound className="mr-2 h-4 w-4" /> Send Verification Code
                  </>
                )}
              </Button>
            ) : (
              /* OTP Form */
              <div className="space-y-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground">
                    Enter 6-Digit Verification Code
                  </p>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Resend code
                  </button>
                </div>

                {devOtpHint ? (
                  <div className="flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
                    <span>
                      Dev OTP Code: <strong>{devOtpHint}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtp(devOtpHint)}
                      className="rounded bg-primary px-2 py-0.5 text-[11px] text-primary-foreground hover:opacity-90"
                    >
                      Autofill
                    </button>
                  </div>
                ) : null}

                <Field label="" htmlFor="verify-otp-input" error={errors.otp}>
                  <div className="relative">
                    <Input
                      id="verify-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      value={otp}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setOtp(val);
                        if (errors.otp) setErrors((prev) => ({ ...prev, otp: undefined }));
                      }}
                      className="text-center font-mono text-lg tracking-widest pl-9"
                    />
                    <KeyRound
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                </Field>

                <Button
                  type="button"
                  className="w-full justify-center"
                  size="lg"
                  onClick={handleVerifyOtp}
                  disabled={verifyingOtp || otp.length !== 6}
                >
                  {verifyingOtp ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying code...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="mr-2 h-4 w-4" /> Verify Email &amp; Complete Affiliation
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Fallback Option */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleManualSubmit}
                disabled={manualSubmitting || !sel.collegeId}
                className="text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                {manualSubmitting
                  ? "Submitting request..."
                  : "Don't have a college email? Request manual admin verification"}
              </button>
            </div>
          </div>
        )}

        {/* Verification Status Badge */}
        {verificationStatus !== "unverified" ? (
          <div className="pt-2">
            <VerificationBadge status={verificationStatus} />
          </div>
        ) : null}
      </div>
    </AuthLayout>
  );
}
