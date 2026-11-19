import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Mail, Phone, Chrome } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { DemoNote } from "@/components/StatusBadges";
import { signInDemo } from "@/services/authService";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — Kampnexa" },
      {
        name: "description",
        content: "Log in to Kampnexa to buy, sell and grow on your campus. Demo prototype login.",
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

type Mode = "choose" | "email" | "phone";

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("choose");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const finish = (opts: {
    name: string;
    email: string;
    phone?: string;
    method: "google" | "email" | "phone";
  }) => {
    signInDemo(opts);
    toast.success("Signed in to the demo session.");
    navigate({ to: "/student/dashboard" });
  };

  const submitEmail = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    finish({ name: email.split("@")[0] ?? "Student", email, method: "email" });
  };

  const submitPhone = () => {
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s/g, ""))) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setError("");
    finish({ name: "Student", email: `${phone}@demo.kampnexa.in`, phone, method: "phone" });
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
      <div className="space-y-4">
        {mode === "choose" ? (
          <>
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-center"
              onClick={() =>
                finish({
                  name: "Demo Student",
                  email: "demo.student@kampnexa.in",
                  method: "google",
                })
              }
            >
              <Chrome className="h-4 w-4" aria-hidden /> Continue with Google
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-center"
              onClick={() => setMode("email")}
            >
              <Mail className="h-4 w-4" aria-hidden /> Continue with college email
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-center"
              onClick={() => setMode("phone")}
            >
              <Phone className="h-4 w-4" aria-hidden /> Continue with phone
            </Button>
            <DemoNote>
              Prototype login: no passwords are used and nothing is sent to a server. Real
              authentication must be handled by a secure backend.
            </DemoNote>
          </>
        ) : null}

        {mode === "email" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitEmail();
            }}
            className="space-y-4"
          >
            <Field label="College email" htmlFor="login-email" error={error} required>
              <Input
                id="login-email"
                type="email"
                placeholder="you@college.ac.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </Field>
            <Button type="submit" size="lg" className="w-full">
              Continue
            </Button>
            <button
              type="button"
              onClick={() => setMode("choose")}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to other options
            </button>
          </form>
        ) : null}

        {mode === "phone" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPhone();
            }}
            className="space-y-4"
          >
            <Field
              label="Mobile number"
              htmlFor="login-phone"
              error={error}
              hint="We never share your number publicly."
              required
            >
              <Input
                id="login-phone"
                type="tel"
                inputMode="numeric"
                placeholder="98XXXXXX21"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
            </Field>
            <Button type="submit" size="lg" className="w-full">
              Continue
            </Button>
            <button
              type="button"
              onClick={() => setMode("choose")}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to other options
            </button>
          </form>
        ) : null}
      </div>
    </AuthLayout>
  );
}
