import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Lock, User, AlertCircle, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { loginUser, homePathFor } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";
import { NOINDEX } from "@/lib/seo";

/** Only follow same-site redirects that belong to the signed-in user's portal. */
function safeRedirect(target: string | undefined, role: "STUDENT" | "EMPLOYER" | "ADMIN"): string {
  const home = homePathFor(role);
  if (!target || !target.startsWith("/") || target.startsWith("//")) return home;
  if (role === "EMPLOYER" && !target.startsWith("/employer")) return home;
  if (role !== "EMPLOYER" && target.startsWith("/employer")) return home;
  if (target === "/login" || target === "/signup") return home;
  return target;
}

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Login — Kampnexa" },
      NOINDEX,
      {
        name: "description",
        content: "Log in to Kampnexa to buy, sell and grow on your campus.",
      },
      { property: "og:title", content: "Login — Kampnexa" },
      {
        property: "og:description",
        content: "Log in to Kampnexa, your campus marketplace and careers platform.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedLogin = login.trim();
    if (!trimmedLogin) {
      setError("Please enter your email, phone number or username.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginUser({ login: trimmedLogin, password });
      toast.success(`Welcome back, ${res.user.name || res.user.username}!`);
      navigate({ to: safeRedirect(search.redirect, res.user.role) });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || "Invalid credentials. Please verify and try again.");
      } else {
        setError("Unable to connect to the authentication server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue buying, selling and growing on your campus."
      footer={
        <>
          New to Kampnexa?{" "}
          <button
            onClick={() => navigate({ to: "/signup" })}
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        ) : null}

        <Field label="Email, phone or username" htmlFor="login-identifier" required>
          <div className="relative">
            <Input
              id="login-identifier"
              type="text"
              placeholder="Email or phone"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              disabled={submitting}
              className="pl-9"
              required
            />
            <User
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="login-password" required>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={submitting}
              className="pl-9 pr-10"
              required
            />
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              tabIndex={-1}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <div className="-mt-1 text-right">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full justify-center" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in...
            </>
          ) : (
            "Log in"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
