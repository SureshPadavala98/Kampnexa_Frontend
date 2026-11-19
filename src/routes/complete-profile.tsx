import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AuthLayout, type FlowStep } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import { saveProfile } from "@/services/authService";
import type { StudentProfile } from "@/services/store";
import { useKampnexa } from "@/hooks/useKampnexa";

export const Route = createFileRoute("/complete-profile")({
  head: () => ({
    meta: [
      { title: "Complete your profile — Kampnexa" },
      {
        name: "description",
        content:
          "Add your course, year, skills and contact preferences to finish your Kampnexa student profile.",
      },
      { property: "og:title", content: "Complete your profile — Kampnexa" },
      {
        property: "og:description",
        content:
          "Add your course, year, skills and contact preferences to finish your Kampnexa student profile.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: CompleteProfilePage,
});

const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "5th year", "Postgraduate"];

function CompleteProfilePage() {
  const navigate = useNavigate();
  const state = useKampnexa();
  const [form, setForm] = useState({
    fullName: state.profile?.fullName ?? state.user?.name ?? "",
    course: state.profile?.course ?? "",
    year: state.profile?.year ?? "",
    graduationYear: state.profile?.graduationYear ?? "",
    skills: state.profile?.skills.join(", ") ?? "",
    contactEmail: state.profile?.contactEmail ?? state.user?.email ?? "",
    contactPhone: state.profile?.contactPhone ?? state.user?.phone ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const steps: FlowStep[] = [
    { key: "account", label: "Account", done: true, current: false },
    {
      key: "verify",
      label: "Verify college",
      done: state.verification === "verified",
      current: state.verification !== "verified",
    },
    { key: "profile", label: "Profile", done: false, current: true },
  ];

  const submit = () => {
    const errs: Record<string, string> = {};
    if (form.fullName.trim().length < 3) errs.fullName = "Enter your full name.";
    if (!form.course.trim()) errs.course = "Enter your course or branch.";
    if (!form.year) errs.year = "Select your current academic year.";
    if (!/^(19|20)\d{2}$/.test(form.graduationYear))
      errs.graduationYear = "Enter a valid graduation year.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const profile: StudentProfile = {
      fullName: form.fullName.trim(),
      course: form.course.trim(),
      year: form.year,
      graduationYear: form.graduationYear,
      skills: form.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      showEmail: true,
      showPhone: false,
    };
    saveProfile(profile);
    toast.success("Profile saved locally. Welcome to Kampnexa!");
    navigate({ to: "/student/dashboard" });
  };

  return (
    <AuthLayout
      title="Complete your profile"
      subtitle="This helps buyers and employers trust your listings and applications."
      steps={steps}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        <Field label="Full name" htmlFor="cp-name" error={errors.fullName} required>
          <Input
            id="cp-name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            autoComplete="name"
          />
        </Field>
        <Field
          label="Course / branch"
          htmlFor="cp-course"
          error={errors.course}
          hint="e.g. B.Tech CSE, B.Com, BSc Physics"
          required
        >
          <Input
            id="cp-course"
            value={form.course}
            onChange={(e) => setForm({ ...form, course: e.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current academic year" htmlFor="cp-year" error={errors.year} required>
            <Select
              id="cp-year"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
            >
              <option value="">Select year</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Graduation year" htmlFor="cp-grad" error={errors.graduationYear} required>
            <Input
              id="cp-grad"
              inputMode="numeric"
              maxLength={4}
              value={form.graduationYear}
              onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
              placeholder="2028"
            />
          </Field>
        </div>
        <Field
          label="Skills"
          htmlFor="cp-skills"
          hint="Comma separated. These power opportunity recommendations."
        >
          <Input
            id="cp-skills"
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            placeholder="Python, React, Communication"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact email (optional)" htmlFor="cp-email">
            <Input
              id="cp-email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
          </Field>
          <Field label="Contact phone (optional)" htmlFor="cp-phone">
            <Input
              id="cp-phone"
              type="tel"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            />
          </Field>
        </div>
        <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-secondary-foreground">
          Contact details are private by default. You control exactly what is shared on the Profile
          page — nothing is public until you switch it on.
        </p>
        <Button type="submit" size="lg" className="w-full">
          Save profile &amp; go to dashboard
        </Button>
      </form>
    </AuthLayout>
  );
}
