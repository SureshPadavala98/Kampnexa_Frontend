import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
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
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { registerUser, sendSignupOtp } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign up — Kampnexa" },
      {
        name: "description",
        content: "Create your free Kampnexa student account and verify your college.",
      },
      { property: "og:title", content: "Sign up — Kampnexa" },
      {
        property: "og:description",
        content: "Create your free Kampnexa student account and verify your college.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SignupPage,
});

const DISALLOWED_EMAIL_DOMAINS = [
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
  otp?: string;
  general?: string;
}

function SignupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"details" | "otp">("details");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone_number: "",
    password: "",
    password_confirm: "",
  });
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [sendingOtp, setSendingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Countdown timer effect for OTP resend cooldown
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleChange = (field: keyof typeof formData) => (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
    setFormData((prev) => ({ ...prev, phone_number: digits }));
    if (errors.phone_number) {
      setErrors((prev) => ({ ...prev, phone_number: undefined }));
    }
  };

  const validateDetails = (): boolean => {
    const errs: FormErrors = {};
    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone_number.trim();

    if (!name || name.length < 2) {
      errs.name = "Please enter your full name.";
    }

    const domain = email.includes("@") ? email.split("@")[1].toLowerCase() : "";
    const isDisallowed = DISALLOWED_EMAIL_DOMAINS.some(
      (d) => domain === d || domain.endsWith("." + d),
    );
    const isTestingDomain = domain.includes("yopmail");
    const validAcademicPatterns = [".ac.in", ".edu.in", ".edu", ".res.in", ".ernet.in", ".ac.", ".edu."];
    const isAcademic =
      isTestingDomain ||
      validAcademicPatterns.some((ext) => domain.endsWith(ext) || domain.includes(ext)) ||
      ["college", "univ", "campus", "institute", "academy", "school"].some((kw) =>
        domain.includes(kw),
      );

    if (!email) {
      errs.email = "Please enter your college email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Please enter a valid email address.";
    } else if (isDisallowed) {
      errs.email = "Personal email addresses (@gmail.com, @outlook.com, etc.) are not allowed. Please enter your college email.";
    } else if (!isAcademic) {
      errs.email = "Please use your official college email address (e.g. rahul@college.ac.in or student@university.edu) or @yopmail.com for testing.";
    }

    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      errs.phone_number = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210).";
    }

    if (!formData.password) {
      errs.password = "Password is required.";
    } else if (formData.password.length < 8) {
      errs.password = "Password must be at least 8 characters long.";
    }

    if (!formData.password_confirm) {
      errs.password_confirm = "Please confirm your password.";
    } else if (formData.password !== formData.password_confirm) {
      errs.password_confirm = "Passwords do not match.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateDetails()) return;

    setSendingOtp(true);
    setErrors({});

    try {
      const res = await sendSignupOtp(formData.email.trim().toLowerCase());
      if (res.dev_otp) {
        setDevOtpHint(res.dev_otp);
      }
      setCountdown(60);
      setStep("otp");
      toast.success(res.message || `Verification code sent to ${formData.email}`);
    } catch (err) {
      if (err instanceof ApiError && err.data.errors) {
        const fieldErrors: FormErrors = {};
        for (const [key, val] of Object.entries(err.data.errors)) {
          const msg = Array.isArray(val) ? val.join(" ") : String(val);
          if (key in formData) {
            fieldErrors[key as keyof FormErrors] = msg;
          } else {
            fieldErrors.general = fieldErrors.general ? `${fieldErrors.general} ${msg}` : msg;
          }
        }
        setErrors(fieldErrors);
      } else if (err instanceof ApiError) {
        setErrors({ general: err.message });
      } else {
        setErrors({ general: "Failed to send verification code. Please check your network and try again." });
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || sendingOtp) return;

    setSendingOtp(true);
    setErrors({});

    try {
      const res = await sendSignupOtp(formData.email.trim().toLowerCase());
      if (res.dev_otp) {
        setDevOtpHint(res.dev_otp);
      }
      setCountdown(60);
      toast.success(res.message || "A new verification code has been sent.");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors({ otp: err.message });
      } else {
        setErrors({ otp: "Failed to resend code. Please try again." });
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setErrors({ otp: "Please enter the complete 6-digit verification code." });
      return;
    }

    setSubmitting(true);
    setErrors({});

    // Auto-generate clean username from Full Name with a 4-digit random suffix
    const cleanBase = formData.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "") || "student";
    const autoUsername = `${cleanBase.slice(0, 25)}_${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      await registerUser({
        username: autoUsername,
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone_number: formData.phone_number.trim() || undefined,
        password: formData.password,
        password_confirm: formData.password_confirm,
        otp_code: cleanOtp,
        role: "STUDENT",
      });

      toast.success("Account created and email verified! Next, verify your college.");
      navigate({ to: "/verify-college" });
    } catch (err) {
      if (err instanceof ApiError && err.data.errors) {
        const fieldErrors: FormErrors = {};
        for (const [key, val] of Object.entries(err.data.errors)) {
          const msg = Array.isArray(val) ? val.join(" ") : String(val);
          if (key === "otp_code") {
            fieldErrors.otp = msg;
          } else if (key in formData) {
            fieldErrors[key as keyof FormErrors] = msg;
          } else {
            fieldErrors.general = fieldErrors.general ? `${fieldErrors.general} ${msg}` : msg;
          }
        }
        setErrors(fieldErrors);
      } else if (err instanceof ApiError) {
        setErrors({ otp: err.message });
      } else {
        setErrors({ general: "Failed to create account. Please check your network and try again." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title={step === "details" ? "Create your account" : "Verify your email"}
      subtitle={
        step === "details"
          ? "Free for students. We'll verify your college email with a 6-digit code."
          : `We sent a 6-digit verification code to ${formData.email}`
      }
      footer={
        step === "details" ? (
          <>
            Already have an account?{" "}
            <button
              onClick={() => navigate({ to: "/login" })}
              className="font-semibold text-primary hover:underline"
            >
              Log in
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setStep("details");
              setErrors({});
            }}
            className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Edit account details
          </button>
        )
      }
    >
      {step === "details" ? (
        /* STEP 1: Registration Form */
        <form onSubmit={handleRequestOtp} className="space-y-4">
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
                required
              />
              <User
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>

          <Field
            label="College Email"
            htmlFor="signup-email"
            error={errors.email}
            hint="Use your institutional email (e.g. .ac.in, .edu.in, .edu) or @yopmail.com for testing."
            required
          >
            <div className="relative">
              <Input
                id="signup-email"
                type="email"
                placeholder="rahul@college.ac.in"
                value={formData.email}
                onChange={handleChange("email")}
                autoComplete="email"
                disabled={sendingOtp}
                className="pl-9"
                required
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
            hint="10-digit Indian mobile number (e.g. 9876543210)."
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
                  required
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
                  required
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

          <Button type="submit" size="lg" className="mt-2 w-full justify-center" disabled={sendingOtp}>
            {sendingOtp ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending verification code...
              </>
            ) : (
              "Verify Email & Continue →"
            )}
          </Button>
        </form>
      ) : (
        /* STEP 2: OTP Verification */
        <form onSubmit={handleCompleteSignup} className="space-y-5">
          {errors.general ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{errors.general}</span>
            </div>
          ) : null}

          {/* Email Confirmation Chip */}
          <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Verification code sent to</p>
                <p className="truncate text-xs font-semibold text-foreground">{formData.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("details");
                setErrors({});
              }}
              className="text-xs font-medium text-primary hover:underline ml-2 shrink-0"
            >
              Change
            </button>
          </div>

          {/* Dev OTP Helper */}
          {devOtpHint ? (
            <div className="flex items-center justify-between rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary">
              <span>
                Dev OTP: <strong>{devOtpHint}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setOtp(devOtpHint);
                  if (errors.otp) setErrors((prev) => ({ ...prev, otp: undefined }));
                }}
                className="rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:opacity-90"
              >
                Autofill
              </button>
            </div>
          ) : null}

          <Field
            label="Enter 6-Digit Verification Code"
            htmlFor="signup-otp-input"
            error={errors.otp}
            required
          >
            <div className="relative">
              <Input
                id="signup-otp-input"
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
                autoFocus
                disabled={submitting}
                className="text-center font-mono text-xl tracking-widest pl-9 h-12"
              />
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>

          {/* Resend Cooldown */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Didn't receive the email?</span>
            {countdown > 0 ? (
              <span className="text-muted-foreground">Resend code in {countdown}s</span>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={sendingOtp}
                className="font-semibold text-primary hover:underline disabled:opacity-50"
              >
                {sendingOtp ? "Sending..." : "Resend code"}
              </button>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying & creating account...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" /> Verify & Create Account
              </>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
