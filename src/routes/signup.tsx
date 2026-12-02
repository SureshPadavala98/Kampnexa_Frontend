import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  Lock,
  User,
  Mail,
  Phone,
  AlertCircle,
  Loader2,
  Building2,
  Globe,
  GraduationCap,
  BriefcaseBusiness,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { registerUser, sendSignupOtp } from "@/services/authService";
import { errorMessage, fieldErrors } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

type SignupRole = "student" | "employer";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { role?: SignupRole } => ({
    role:
      search.role === "employer" ? "employer" : search.role === "student" ? "student" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign up — Kampnexa" },
      {
        name: "description",
        content:
          "Create your free Kampnexa account: students verify their college, employers post opportunities.",
      },
      { property: "og:title", content: "Sign up — Kampnexa" },
      {
        property: "og:description",
        content: "Create your free Kampnexa account.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SignupPage,
});

const PERSONAL_EMAIL_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "yahoo.co.in",
  "yahoo.in",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "zoho.com",
  "zohomail.in",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "mail.com",
  "gmx.com",
  "rediffmail.com",
  "yandex.com",
];

interface FormErrors {
  name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  password_confirm?: string;
  company_name?: string;
  company_website?: string;
  otp?: string;
  general?: string;
}

const RESEND_SECONDS = 60;

const EMPTY_FORM = {
  name: "",
  email: "",
  phone_number: "",
  password: "",
  password_confirm: "",
  company_name: "",
  company_website: "",
};

function isPersonalEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return PERSONAL_EMAIL_DOMAINS.some((d) => domain === d || domain.endsWith("." + d));
}

function SignupPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [role, setRole] = useState<SignupRole>(search.role ?? "student");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<"details" | "otp">("details");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const isEmployer = role === "employer";
  const cleanEmail = formData.email.trim().toLowerCase();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleChange =
    (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
    setFormData((prev) => ({ ...prev, phone_number: digits }));
    if (errors.phone_number) setErrors((prev) => ({ ...prev, phone_number: undefined }));
  };

  /** Map API errors onto form fields; anything unknown goes to the general banner. */
  const applyApiErrors = (err: unknown, fallback: string): FormErrors => {
    const next: FormErrors = {};
    for (const [key, msg] of Object.entries(fieldErrors(err))) {
      if (key === "otp_code") next.otp = msg;
      else if (key in EMPTY_FORM) next[key as keyof FormErrors] = msg;
      else next.general = next.general ? `${next.general} ${msg}` : msg;
    }
    if (!Object.keys(next).length) next.general = errorMessage(err, fallback);
    setErrors(next);
    return next;
  };

  const switchRole = (next: SignupRole) => {
    setRole(next);
    setErrors({});
  };

  const validate = (): boolean => {
    const errs: FormErrors = {};
    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone_number.trim();

    if (name.length < 2) errs.name = "Please enter your full name.";

    if (!email) {
      errs.email = isEmployer
        ? "Please enter your work email."
        : "Please enter your college email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Please enter a valid email address.";
    } else if (isPersonalEmail(email)) {
      errs.email = isEmployer
        ? "Please use your company email address, not a personal one."
        : "Personal email addresses (Gmail, Outlook, etc.) are not allowed. Use your college email.";
    }

    if (isEmployer) {
      if (formData.company_name.trim().length < 2)
        errs.company_name = "Please enter your company name.";
      const site = formData.company_website.trim();
      if (site && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(site)) {
        errs.company_website = "Enter a full URL, e.g. https://yourcompany.com";
      }
    }

    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      errs.phone_number = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210).";
    }

    if (!formData.password) errs.password = "Password is required.";
    else if (formData.password.length < 8)
      errs.password = "Password must be at least 8 characters long.";

    if (!formData.password_confirm) errs.password_confirm = "Please confirm your password.";
    else if (formData.password !== formData.password_confirm)
      errs.password_confirm = "Passwords do not match.";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const requestCode = async (): Promise<boolean> => {
    setSendingOtp(true);
    try {
      const res = await sendSignupOtp(cleanEmail, isEmployer ? "EMPLOYER" : "STUDENT");
      setDevOtp(res.dev_otp ?? null);
      setCooldown(RESEND_SECONDS);
      toast.success(res.message || `Verification code sent to ${cleanEmail}.`);
      return true;
    } catch (err) {
      const mapped = applyApiErrors(err, "Couldn't send the verification code. Please try again.");
      // On the code screen, show a rate limit or outage next to the code input.
      if (step === "otp" && (mapped.email || mapped.general)) {
        setErrors({ otp: mapped.email ?? mapped.general });
      }
      return false;
    } finally {
      setSendingOtp(false);
    }
  };

  // Step 1: validate the form locally, then email a code.
  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setErrors({});
    setOtp("");
    if (await requestCode()) setStep("otp");
  };

  const handleResend = async () => {
    if (cooldown > 0 || sendingOtp) return;
    setErrors({});
    await requestCode();
  };

  // Step 2: create the account with the code.
  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: "Enter the 6-digit code from your email." });
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      await registerUser({
        name: formData.name.trim(),
        email: cleanEmail,
        phone_number: formData.phone_number.trim() || undefined,
        password: formData.password,
        password_confirm: formData.password_confirm,
        otp_code: otp,
        role: isEmployer ? "EMPLOYER" : "STUDENT",
        ...(isEmployer
          ? {
              company_name: formData.company_name.trim(),
              company_website: formData.company_website.trim() || undefined,
            }
          : {}),
      });

      if (isEmployer) {
        toast.success("Account created! Complete your company profile to start posting.");
        navigate({ to: "/employer/dashboard" });
      } else {
        toast.success("Account created! Next, verify your college.");
        navigate({ to: "/verify-college" });
      }
    } catch (err) {
      const mapped = applyApiErrors(err, "Failed to create account. Please try again.");
      // A problem with the details themselves: send the user back to fix them.
      if (Object.keys(mapped).some((k) => k !== "otp" && k !== "general")) {
        setStep("details");
        toast.error("Please fix the highlighted details.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const backToDetails = () => {
    setStep("details");
    setErrors({});
  };

  return (
    <AuthLayout
      title={step === "details" ? "Create your account" : "Verify your email"}
      subtitle={
        step === "otp"
          ? `We sent a 6-digit code to ${cleanEmail}. It expires in 10 minutes.`
          : isEmployer
            ? "Post internships and jobs, and hire from verified college students."
            : "Free for students. We'll confirm your college email with a 6-digit code."
      }
      footer={
        step === "details" ? (
          <>
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <button
            type="button"
            onClick={backToDetails}
            className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Edit account details
          </button>
        )
      }
    >
      {step === "otp" ? (
        <form onSubmit={handleCompleteSignup} className="space-y-5" noValidate>
          {errors.general ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{errors.general}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Mail className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Code sent to</p>
                <p className="truncate text-xs font-semibold text-foreground">{cleanEmail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={backToDetails}
              className="ml-2 shrink-0 text-xs font-medium text-primary hover:underline"
            >
              Change
            </button>
          </div>

          {devOtp ? (
            <div className="flex items-center justify-between rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-2 text-xs text-foreground">
              <span>
                Development mode: your code is <strong className="font-mono">{devOtp}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setOtp(devOtp);
                  setErrors((prev) => ({ ...prev, otp: undefined }));
                }}
                className="rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-90"
              >
                Autofill
              </button>
            </div>
          ) : null}

          <Field label="Verification code" htmlFor="signup-otp" error={errors.otp} required>
            <div className="relative">
              <Input
                id="signup-otp"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (errors.otp) setErrors((prev) => ({ ...prev, otp: undefined }));
                }}
                autoComplete="one-time-code"
                autoFocus
                disabled={submitting}
                className="h-12 pl-9 text-center font-mono text-xl tracking-widest"
              />
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">No email? Check your spam folder.</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || sendingOtp || submitting}
              className="font-semibold text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
            >
              {sendingOtp
                ? "Sending…"
                : cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : "Resend code"}
            </button>
          </div>

          <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating account...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden /> Verify &amp; create account
              </>
            )}
          </Button>
        </form>
      ) : (
        <>
          <div
            className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1"
            role="tablist"
            aria-label="Account type"
          >
            {(
              [
                { value: "student", label: "I'm a student", icon: GraduationCap },
                { value: "employer", label: "I'm hiring", icon: BriefcaseBusiness },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={role === opt.value}
                onClick={() => switchRole(opt.value)}
                disabled={sendingOtp}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  role === opt.value
                    ? "bg-card text-foreground shadow-soft"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <opt.icon className="h-4 w-4" aria-hidden />
                {opt.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleDetailsSubmit} className="space-y-4" noValidate>
            {errors.general ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{errors.general}</span>
              </div>
            ) : null}

            <Field label="Full Name" htmlFor="signup-name" error={errors.name} required>
              <div className="relative">
                <Input
                  id="signup-name"
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={formData.name}
                  onChange={handleChange("name")}
                  autoComplete="name"
                  disabled={sendingOtp}
                  className="pl-9"
                />
                <User
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </Field>

            {isEmployer ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Company Name"
                  htmlFor="signup-company"
                  error={errors.company_name}
                  required
                >
                  <div className="relative">
                    <Input
                      id="signup-company"
                      type="text"
                      placeholder="Acme Technologies"
                      value={formData.company_name}
                      onChange={handleChange("company_name")}
                      autoComplete="organization"
                      disabled={sendingOtp}
                      className="pl-9"
                    />
                    <Building2
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                </Field>
                <Field
                  label="Website (Optional)"
                  htmlFor="signup-website"
                  error={errors.company_website}
                >
                  <div className="relative">
                    <Input
                      id="signup-website"
                      type="url"
                      placeholder="https://acme.com"
                      value={formData.company_website}
                      onChange={handleChange("company_website")}
                      autoComplete="url"
                      disabled={sendingOtp}
                      className="pl-9"
                    />
                    <Globe
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                </Field>
              </div>
            ) : null}

            <Field
              label={isEmployer ? "Work Email" : "College Email"}
              htmlFor="signup-email"
              error={errors.email}
              hint={
                isEmployer
                  ? "Use your company email so students can trust your postings."
                  : "Use your official college email (for example name@college.ac.in or .edu.in)."
              }
              required
            >
              <div className="relative">
                <Input
                  id="signup-email"
                  type="email"
                  placeholder={isEmployer ? "you@company.com" : "rahul@college.ac.in"}
                  value={formData.email}
                  onChange={handleChange("email")}
                  autoComplete="email"
                  disabled={sendingOtp}
                  className="pl-9"
                />
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </Field>

            <Field
              label="Mobile Number (Optional)"
              htmlFor="signup-phone"
              error={errors.phone_number}
              hint="10-digit Indian mobile number. You can log in with it too."
            >
              <div className="relative">
                <Input
                  id="signup-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={formData.phone_number}
                  onChange={handlePhoneChange}
                  autoComplete="tel"
                  disabled={sendingOtp}
                  className="pl-9"
                />
                <Phone
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Password" htmlFor="signup-password" error={errors.password} required>
                <div className="relative">
                  <Input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 chars"
                    value={formData.password}
                    onChange={handleChange("password")}
                    autoComplete="new-password"
                    disabled={sendingOtp}
                    className="pl-9 pr-10"
                  />
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Field
                label="Confirm Password"
                htmlFor="signup-confirm-password"
                error={errors.password_confirm}
                required
              >
                <div className="relative">
                  <Input
                    id="signup-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter password"
                    value={formData.password_confirm}
                    onChange={handleChange("password_confirm")}
                    autoComplete="new-password"
                    disabled={sendingOtp}
                    className="pl-9 pr-10"
                  />
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </Field>
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-2 w-full justify-center"
              disabled={sendingOtp}
            >
              {sendingOtp ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending verification code...
                </>
              ) : (
                "Verify email & continue →"
              )}
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
