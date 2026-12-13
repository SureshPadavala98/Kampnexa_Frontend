import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Loader2, Mail, KeyRound, Lock } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { requestPasswordReset, resetPassword } from "@/services/authService";
import { errorMessage, fieldErrors } from "@/lib/apiClient";
import { NOINDEX } from "@/lib/seo";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [{ title: "Reset password — Kampnexa" }, NOINDEX],
  }),
  component: ForgotPasswordPage,
});

const RESEND_SECONDS = 60;

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrors({ email: "Please enter the email address you signed up with." });
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      const res = await requestPasswordReset(trimmed);
      setDevOtp(res.dev_otp ?? null);
      setStep("reset");
      setCooldown(RESEND_SECONDS);
      toast.success(res.message || "If an account exists for that email, we've sent a reset code.");
    } catch (err) {
      setErrors({ general: errorMessage(err, "Couldn't send the reset code.") });
    } finally {
      setSubmitting(false);
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^\d{6}$/.test(otp.trim())) errs.otp = "Enter the 6-digit code from your email.";
    if (password.length < 8) errs.new_password = "Password must be at least 8 characters long.";
    if (password !== confirm) errs.new_password_confirm = "Passwords do not match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      await resetPassword({ email, otp, new_password: password, new_password_confirm: confirm });
      toast.success("Password updated. Log in with your new password.");
      navigate({ to: "/login" });
    } catch (err) {
      const perField = fieldErrors(err);
      setErrors(
        Object.keys(perField).length
          ? perField
          : { general: errorMessage(err, "Couldn't reset your password.") },
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle={
        step === "email"
          ? "Enter your account email and we'll send you a 6-digit code."
          : `Enter the code we sent to ${email.trim()} and choose a new password.`
      }
      footer={
        <>
          Remembered it?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Back to login
          </Link>
        </>
      }
    >
      {errors.general || errors.non_field_errors || (errors.email && step === "reset") ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{errors.general || errors.non_field_errors || errors.email}</span>
        </div>
      ) : null}

      {step === "email" ? (
        <form onSubmit={sendCode} className="space-y-4" noValidate>
          <Field label="Email" htmlFor="reset-email" error={errors.email} required>
            <div className="relative">
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                autoComplete="email"
                disabled={submitting}
                className="pl-9"
              />
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>
          <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Send reset code
          </Button>
        </form>
      ) : (
        <form onSubmit={submitReset} className="space-y-4" noValidate>
          {devOtp ? (
            <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-foreground">
              Development mode: your code is <strong className="font-mono">{devOtp}</strong>
            </p>
          ) : null}
          <Field label="Reset code" htmlFor="reset-otp" error={errors.otp} required>
            <div className="relative">
              <Input
                id="reset-otp"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                autoComplete="one-time-code"
                disabled={submitting}
                className="pl-9 font-mono tracking-widest"
              />
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>
          <Field label="New password" htmlFor="reset-password" error={errors.new_password} required>
            <div className="relative">
              <Input
                id="reset-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                disabled={submitting}
                className="pl-9"
              />
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>
          <Field
            label="Confirm new password"
            htmlFor="reset-confirm"
            error={errors.new_password_confirm}
            required
          >
            <div className="relative">
              <Input
                id="reset-confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                disabled={submitting}
                className="pl-9"
              />
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
          </Field>
          <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Update password
          </Button>
          <div className="flex justify-between text-xs">
            <button
              type="button"
              className="font-semibold text-muted-foreground hover:text-foreground"
              onClick={() => {
                setStep("email");
                setErrors({});
              }}
            >
              Use a different email
            </button>
            <button
              type="button"
              className="font-semibold text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
              disabled={cooldown > 0 || submitting}
              onClick={() => sendCode()}
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
