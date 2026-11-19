import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Mail, Phone, Chrome } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { DemoNote } from "@/components/StatusBadges";
import { signInDemo } from "@/services/authService";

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

type Mode = "choose" | "email" | "phone";

function SignupPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("choose");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string }>({});

  const next = (opts: {
    name: string;
    email: string;
    phone?: string;
    method: "google" | "email" | "phone";
  }) => {
    signInDemo(opts);
    toast.success("Account created in demo mode. Next: verify your college.");
    navigate({ to: "/verify-college" });
  };

  const submit = () => {
    const errs: typeof errors = {};
    if (mode !== "phone" && name.trim().length < 3) errs.name = "Please enter your full name.";
    if (mode === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = "Enter a valid email address.";
    if (mode === "phone" && !/^[6-9]\d{9}$/.test(phone.replace(/\s/g, "")))
      errs.phone = "Enter a valid 10-digit Indian mobile number.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (mode === "email") {
      next({ name: name.trim(), email, method: "email" });
    } else if (mode === "phone") {
      next({
        name: name.trim() || "Student",
        email: `${phone}@demo.kampnexa.in`,
        phone,
        method: "phone",
      });
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free for students. Next, you'll verify your college affiliation."
      footer={
        <>
          Already have an account?{" "}
          <button
            onClick={() => navigate({ to: "/login" })}
            className="font-semibold text-primary hover:underline"
          >
            Log in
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
                next({ name: "Demo Student", email: "demo.student@kampnexa.in", method: "google" })
              }
            >
              <Chrome className="h-4 w-4" aria-hidden /> Sign up with Google
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-center"
              onClick={() => setMode("email")}
            >
              <Mail className="h-4 w-4" aria-hidden /> Sign up with college email
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-center"
              onClick={() => setMode("phone")}
            >
              <Phone className="h-4 w-4" aria-hidden /> Sign up with phone
            </Button>
            <DemoNote>
              Prototype signup: accounts are created locally on this device only. No passwords are
              stored and no data leaves your browser.
            </DemoNote>
          </>
        ) : null}

        {mode !== "choose" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="space-y-4"
          >
            {mode === "email" ? (
              <>
                <Field label="Full name" htmlFor="signup-name" error={errors.name} required>
                  <Input
                    id="signup-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="Your full name"
                  />
                </Field>
                <Field label="College email" htmlFor="signup-email" error={errors.email} required>
                  <Input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="you@college.ac.in"
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Full name" htmlFor="signup-name-phone" error={errors.name} required>
                  <Input
                    id="signup-name-phone"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="Your full name"
                  />
                </Field>
                <Field label="Mobile number" htmlFor="signup-phone" error={errors.phone} required>
                  <Input
                    id="signup-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    placeholder="98XXXXXX21"
                  />
                </Field>
              </>
            )}
            <Button type="submit" size="lg" className="w-full">
              Continue to college verification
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
