import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthLayout, type FlowStep } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import { getStudentProfile, updateStudentProfile, createSkill } from "@/services/profileService";
import { ACADEMIC_YEARS, type StudentProfileData } from "@/types/student";
import { useKampnexa } from "@/hooks/useKampnexa";
import { errorMessage } from "@/lib/apiClient";
import { useRequireStudent } from "@/hooks/useRequireStudent";
import { Loader2, AlertCircle } from "lucide-react";
import { NOINDEX } from "@/lib/seo";

export const Route = createFileRoute("/complete-profile")({
  head: () => ({
    meta: [
      { title: "Complete your profile — Kampnexa" },
      NOINDEX,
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

function CompleteProfilePage() {
  const navigate = useNavigate();
  const state = useKampnexa();
  const allowed = useRequireStudent();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [profileData, setProfileData] = useState<StudentProfileData | null>(null);

  const [form, setForm] = useState({
    fullName: state.profile?.fullName ?? state.user?.name ?? "",
    course: state.profile?.course ?? "",
    year: state.profile?.year ?? "",
    graduationYear: state.profile?.graduationYear ?? "",
    skills: state.profile?.skills?.join(", ") ?? "",
    contactEmail: state.profile?.contactEmail ?? state.user?.email ?? "",
    contactPhone: state.profile?.contactPhone ?? state.user?.phone ?? "",
  });

  useEffect(() => {
    if (!allowed) return;
    let mounted = true;
    getStudentProfile()
      .then((profile) => {
        if (!mounted) return;
        setProfileData(profile);
        setForm({
          fullName: profile.full_name || profile.username || "",
          course: profile.course || "",
          year: profile.academic_year || "",
          graduationYear: profile.graduation_year ? String(profile.graduation_year) : "",
          skills: profile.skills ? profile.skills.map((s) => s.name).join(", ") : "",
          contactEmail: profile.contact_email || profile.email || "",
          contactPhone: profile.contact_phone || "",
        });
      })
      .catch((err) => mounted && setServerError(errorMessage(err, "Couldn't load your profile.")))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [allowed]);

  const isVerified =
    (profileData?.college_verification_status === "verified" ||
      state.verification === "verified") &&
    !!(profileData?.college?.id || state.collegeId);

  const steps: FlowStep[] = [
    { key: "account", label: "Account", done: true, current: false },
    {
      key: "verify",
      label: "Select college",
      done: isVerified,
      current: !isVerified,
    },
    { key: "profile", label: "Profile", done: false, current: true },
  ];

  const submit = async () => {
    const errs: Record<string, string> = {};
    if (form.fullName.trim().length < 3)
      errs.fullName = "Enter your full name (at least 3 characters).";
    if (!form.course.trim()) errs.course = "Enter your course or branch.";
    if (!form.year) errs.year = "Select your current academic year.";
    const gradYearNum = Number(form.graduationYear);
    if (!/^(19|20)\d{2}$/.test(form.graduationYear) || gradYearNum < 2000 || gradYearNum > 2100) {
      errs.graduationYear = "Enter a valid graduation year (e.g., 2026).";
    }

    const cleanPhone = form.contactPhone.replace(/\D/g, "");
    if (cleanPhone && !/^[6-9]\d{9}$/.test(cleanPhone)) {
      errs.contactPhone = "Enter a valid 10-digit Indian mobile number (e.g., 9876543210).";
    }

    setErrors(errs);
    setServerError("");
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      // Resolve skill tags to IDs by querying/creating them on the backend
      const rawSkillNames = form.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const skillIds: string[] = [];
      const failedSkills: string[] = [];
      for (const name of rawSkillNames.slice(0, 30)) {
        try {
          const skillObj = await createSkill(name.slice(0, 100));
          if (skillObj?.id && !skillIds.includes(skillObj.id)) skillIds.push(skillObj.id);
        } catch {
          failedSkills.push(name);
        }
      }
      if (failedSkills.length) toast.warning(`Couldn't add: ${failedSkills.join(", ")}`);

      await updateStudentProfile({
        full_name: form.fullName.trim(),
        course: form.course.trim(),
        academic_year: form.year,
        graduation_year: gradYearNum,
        skill_ids: skillIds,
        contact_email: form.contactEmail.trim() || undefined,
        contact_phone: cleanPhone || undefined,
      });

      toast.success("Profile saved. Welcome to Kampnexa!");
      navigate({ to: "/student/dashboard" });
    } catch (err) {
      setServerError(errorMessage(err, "Failed to update profile. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Complete your profile"
      subtitle="This helps buyers and employers trust your listings and applications."
      steps={steps}
    >
      {!allowed || loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="mt-2 text-sm">Loading your profile details...</p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          {!isVerified && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-xs text-foreground">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
                <span>
                  You haven&apos;t selected a college yet. You can save your profile now, and pick
                  your college before selling on the marketplace.
                </span>
              </div>
              <Button type="button" size="sm" onClick={() => navigate({ to: "/verify-college" })}>
                Select college →
              </Button>
            </div>
          )}

          {serverError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
              {serverError}
            </div>
          )}

          <Field label="Full name" htmlFor="cp-name" error={errors.fullName} required>
            <Input
              id="cp-name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              autoComplete="name"
              disabled={submitting}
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
              disabled={submitting}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Current academic year" htmlFor="cp-year" error={errors.year} required>
              <Select
                id="cp-year"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                disabled={submitting}
              >
                <option value="">Select year</option>
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y.value} value={y.value}>
                    {y.label}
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
                disabled={submitting}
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
              disabled={submitting}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact email (optional)" htmlFor="cp-email">
              <Input
                id="cp-email"
                type="email"
                value={form.contactEmail}
                readOnly
                aria-readonly="true"
                disabled={submitting}
                className="bg-muted/50 text-muted-foreground cursor-not-allowed focus:border-input focus:ring-0"
              />
            </Field>
            <Field
              label="Contact phone (optional)"
              htmlFor="cp-phone"
              error={errors.contactPhone}
              hint="10-digit Indian mobile number."
            >
              <Input
                id="cp-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                value={form.contactPhone}
                onChange={(e) =>
                  setForm({ ...form, contactPhone: e.target.value.replace(/\D/g, "").slice(0, 10) })
                }
                disabled={submitting}
              />
            </Field>
          </div>
          <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-secondary-foreground">
            Contact details are private by default. You control exactly what is shared on the
            Profile page — nothing is public until you switch it on.
          </p>
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Saving profile...
              </span>
            ) : (
              "Save profile & go to dashboard"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
