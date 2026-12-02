import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, LogOut, ShieldCheck, Clock3, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { Field, Input, Select, Textarea } from "@/components/ui/kampnexa-input";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";
import {
  COMPANY_SIZES,
  getEmployerProfile,
  updateEmployerProfile,
  type EmployerProfile,
} from "@/services/employerService";
import { logoutUser } from "@/services/authService";
import { errorMessage, fieldErrors } from "@/lib/apiClient";
import { initialsOf } from "@/utils/format";

export const Route = createFileRoute("/employer/profile")({
  head: () => ({ meta: [{ title: "Company profile — Kampnexa" }] }),
  component: EmployerProfilePage,
});

type FormState = Pick<
  EmployerProfile,
  | "name"
  | "company_name"
  | "company_description"
  | "website"
  | "industry"
  | "location"
  | "company_size"
>;

function toForm(p: EmployerProfile): FormState {
  return {
    name: p.name || "",
    company_name: p.company_name || "",
    company_description: p.company_description || "",
    website: p.website || "",
    industry: p.industry || "",
    location: p.location || "",
    company_size: p.company_size || "",
  };
}

function EmployerProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<EmployerProfile | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getEmployerProfile()
      .then((p) => {
        if (!active) return;
        setProfile(p);
        setForm(toForm(p));
      })
      .catch(
        (err) => active && setLoadError(errorMessage(err, "Couldn't load your company profile.")),
      );
    return () => {
      active = false;
    };
  }, []);

  if (loadError) {
    return (
      <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
        {loadError}
      </div>
    );
  }

  if (!profile || !form) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => (f ? { ...f, [key]: value } : f));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = "Enter your name.";
    if (form.company_name.trim().length < 2) errs.company_name = "Enter your company name.";
    if (form.website.trim() && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(form.website.trim())) {
      errs.website = "Enter a full URL, e.g. https://yourcompany.com";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const updated = await updateEmployerProfile({
        name: form.name.trim(),
        company_name: form.company_name.trim(),
        company_description: form.company_description.trim(),
        website: form.website.trim(),
        industry: form.industry.trim(),
        location: form.location.trim(),
        company_size: form.company_size,
      });
      setProfile(updated);
      setForm(toForm(updated));
      toast.success("Company profile saved.");
    } catch (err) {
      const perField = fieldErrors(err);
      setErrors(perField);
      if (!Object.keys(perField).length)
        toast.error(errorMessage(err, "Couldn't save your profile."));
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    await logoutUser();
    toast.info("Signed out.");
    navigate({ to: "/" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company profile"
        description="Students see this on every opportunity you post."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <form onSubmit={save} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name" htmlFor="ep-name" error={errors.name} required>
                <Input
                  id="ep-name"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  disabled={saving}
                />
              </Field>
              <Field label="Company name" htmlFor="ep-company" error={errors.company_name} required>
                <Input
                  id="ep-company"
                  value={form.company_name}
                  onChange={(e) => set("company_name", e.target.value)}
                  disabled={saving}
                />
              </Field>
            </div>
            <Field
              label="About the company"
              htmlFor="ep-desc"
              hint="What you do, your team and culture. Shown on your postings."
              error={errors.company_description}
            >
              <Textarea
                id="ep-desc"
                rows={5}
                value={form.company_description}
                onChange={(e) => set("company_description", e.target.value)}
                disabled={saving}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Website" htmlFor="ep-web" error={errors.website}>
                <Input
                  id="ep-web"
                  type="url"
                  placeholder="https://"
                  value={form.website}
                  onChange={(e) => set("website", e.target.value)}
                  disabled={saving}
                />
              </Field>
              <Field label="Industry" htmlFor="ep-industry" error={errors.industry}>
                <Input
                  id="ep-industry"
                  placeholder="e.g. EdTech, FinTech"
                  value={form.industry}
                  onChange={(e) => set("industry", e.target.value)}
                  disabled={saving}
                />
              </Field>
              <Field label="Headquarters" htmlFor="ep-location" error={errors.location}>
                <Input
                  id="ep-location"
                  placeholder="e.g. Bengaluru"
                  value={form.location}
                  onChange={(e) => set("location", e.target.value)}
                  disabled={saving}
                />
              </Field>
              <Field label="Company size" htmlFor="ep-size" error={errors.company_size}>
                <Select
                  id="ep-size"
                  value={form.company_size}
                  onChange={(e) => set("company_size", e.target.value)}
                  disabled={saving}
                >
                  <option value="">Select size</option>
                  {COMPANY_SIZES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save profile
            </Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-5 text-center">
            <span className="gradient-primary mx-auto flex h-16 w-16 items-center justify-center rounded-2xl font-display text-xl font-bold text-primary-foreground shadow-glow">
              {initialsOf(profile.company_name)}
            </span>
            <h3 className="mt-3 text-base font-semibold text-foreground">{profile.company_name}</h3>
            <p className="text-xs text-muted-foreground">{profile.email}</p>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-sm">
              {profile.verification_status === "verified" ? (
                <>
                  <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
                  <span className="font-medium text-success">Verified employer</span>
                </>
              ) : profile.verification_status === "rejected" ? (
                <>
                  <ShieldAlert className="h-4 w-4 text-destructive" aria-hidden />
                  <span className="font-medium text-destructive">Verification not approved</span>
                </>
              ) : (
                <>
                  <Clock3 className="h-4 w-4 text-warning" aria-hidden />
                  <span className="font-medium text-foreground">Verification pending</span>
                </>
              )}
            </div>
          </Card>

          <ChangePasswordCard />

          <Card className="p-5">
            <Button variant="outline" className="w-full justify-start" onClick={signOut}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
