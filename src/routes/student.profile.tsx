import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  GraduationCap,
  LogOut,
  RotateCcw,
  Plus,
  X,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import { Card } from "@/components/ui/kampnexa-badge";
import { VerificationBadge } from "@/components/StatusBadges";
import { ConfirmDialog } from "@/components/ui/Modal";
import { CollegeSelector } from "@/components/CollegeSelector";
import { logoutUser } from "@/services/authService";
import { clearAllDemoData } from "@/services/store";
import {
  getStudentProfile,
  updateStudentProfile,
  createSkill,
} from "@/services/profileService";
import type { College, Skill } from "@/types/student";
import { ACADEMIC_YEARS } from "@/types/student";
import { useKampnexa } from "@/hooks/useKampnexa";
import { initialsOf } from "@/utils/format";
import { ApiError } from "@/lib/apiClient";

export const Route = createFileRoute("/student/profile")({
  head: () => ({
    meta: [
      { title: "Student Profile — Kampnexa" },
      {
        name: "description",
        content: "Manage your Kampnexa student profile, skills, and privacy preferences.",
      },
      { property: "og:title", content: "Student Profile — Kampnexa" },
      {
        property: "og:description",
        content: "Manage your student profile and contact settings on Kampnexa.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const state = useKampnexa();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [college, setCollege] = useState<College | null>(null);
  const [completionPercentage, setCompletionPercentage] = useState(0);

  const [form, setForm] = useState({
    fullName: state.profile?.fullName || state.user?.name || "",
    course: state.profile?.course || "",
    year: state.profile?.year || "",
    graduationYear: state.profile?.graduationYear || "",
    contactEmail: state.profile?.contactEmail || state.user?.email || "",
    contactPhone: state.profile?.contactPhone || state.user?.phone || "",
    showEmail: state.profile?.showEmail ?? false,
    showPhone: state.profile?.showPhone ?? false,
  });

  const [skills, setSkills] = useState<Skill[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [addingSkill, setAddingSkill] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState(false);
  const [selCollege, setSelCollege] = useState({
    state: "",
    city: "",
    collegeId: "",
  });

  useEffect(() => {
    let active = true;
    getStudentProfile()
      .then((p) => {
        if (!active) return;
        setForm({
          fullName: p.full_name || p.username || "",
          course: p.course || "",
          year: p.academic_year || "",
          graduationYear: p.graduation_year ? String(p.graduation_year) : "",
          contactEmail: p.contact_email || p.email || "",
          contactPhone: p.contact_phone || "",
          showEmail: p.is_contact_email_public,
          showPhone: p.is_contact_phone_public,
        });
        setSkills(p.skills || []);
        setCollege(p.college || null);
        setCompletionPercentage(p.profile_completion_percentage || 0);
        if (p.college) {
          setSelCollege({
            state: p.college.state || "",
            city: p.college.city || "",
            collegeId: p.college.id || "",
          });
        }
      })
      .catch(() => {
        // Fallback to store cache if offline
        if (!active) return;
        if (state.profile) {
          setSkills(
            state.profile.skills.map((name, i) => ({ id: `temp-${i}`, name })),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.info("Skill is already added.");
      setNewSkill("");
      return;
    }

    setAddingSkill(true);
    try {
      const created = await createSkill(trimmed);
      setSkills((prev) => [...prev, created]);
      setNewSkill("");
      toast.success(`Skill "${created.name}" added.`);
    } catch {
      toast.error("Could not register skill. Try again.");
    } finally {
      setAddingSkill(false);
    }
  };

  const handleRemoveSkill = (skillId: string) => {
    setSkills((prev) => prev.filter((s) => s.id !== skillId));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.fullName.trim().length < 3) {
      toast.error("Please enter a valid full name (at least 3 characters).");
      return;
    }

    const gradYearNum = form.graduationYear ? Number(form.graduationYear) : null;
    if (gradYearNum && (gradYearNum < 2000 || gradYearNum > 2100)) {
      toast.error("Graduation year must be between 2000 and 2100.");
      return;
    }

    setSaving(true);
    try {
      const validSkillIds = skills
        .filter((s) => !s.id.startsWith("temp-"))
        .map((s) => s.id);

      const updated = await updateStudentProfile({
        full_name: form.fullName.trim(),
        course: form.course.trim(),
        academic_year: form.year || undefined,
        graduation_year: gradYearNum,
        skill_ids: validSkillIds,
        contact_email: form.contactEmail.trim() || undefined,
        contact_phone: form.contactPhone.trim() || undefined,
        is_contact_email_public: form.showEmail,
        is_contact_phone_public: form.showPhone,
      });

      setCollege(updated.college);
      setCompletionPercentage(updated.profile_completion_percentage);
      setSkills(updated.skills || []);
      toast.success("Profile changes saved successfully.");
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message || "Failed to update profile.");
      } else {
        toast.error("An error occurred while saving profile changes.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    toast.info("Signed out of session.");
    navigate({ to: "/" });
  };

  const handleResetData = () => {
    clearAllDemoData();
    setResetDialogOpen(false);
    toast.success("Local demo cache reset.");
    navigate({ to: "/" });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="mt-3 text-sm font-medium">Loading profile information...</p>
      </div>
    );
  }

  const currentName = form.fullName || state.user?.name || "Student";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Profile"
        description="Your verified identity across the campus marketplace and career opportunities."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Main form */}
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">Basic Information</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              This info is visible on your listings and applications.
            </p>

            <form onSubmit={handleSave} className="mt-6 space-y-4">
              <Field label="Full Name" htmlFor="profile-name" required>
                <Input
                  id="profile-name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  disabled={saving}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Course / Branch" htmlFor="profile-course">
                  <Input
                    id="profile-course"
                    value={form.course}
                    onChange={(e) => setForm({ ...form, course: e.target.value })}
                    disabled={saving}
                    placeholder="e.g. B.Tech Computer Science"
                  />
                </Field>
                <Field label="Academic Year" htmlFor="profile-year">
                  <Select
                    id="profile-year"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    disabled={saving}
                  >
                    <option value="">Select year</option>
                    {ACADEMIC_YEARS.map((y) => (
                      <option key={y.value} value={y.value}>
                        {y.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Graduation Year" htmlFor="profile-grad">
                <Input
                  id="profile-grad"
                  value={form.graduationYear}
                  maxLength={4}
                  placeholder="2027"
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                  disabled={saving}
                />
              </Field>

              {/* Skills Section */}
              <div>
                <label className="block text-sm font-medium text-foreground">Skills</label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Used to recommend matching internships, jobs, and hackathons.
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                    >
                      {s.name}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(s.id)}
                        className="rounded p-0.5 hover:bg-muted hover:text-destructive"
                        aria-label={`Remove skill ${s.name}`}
                        disabled={saving}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {skills.length === 0 && (
                    <span className="text-xs text-muted-foreground italic">
                      No skills added yet. Type below to add.
                    </span>
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    placeholder="Add a skill (e.g. React, Python, UI Design)"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    className="max-w-xs"
                    disabled={saving || addingSkill}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSkill(e);
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddSkill}
                    disabled={saving || addingSkill || !newSkill.trim()}
                  >
                    {addingSkill ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4" /> Add
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Privacy & Contact Settings inside main form */}
              <div className="pt-4 border-t border-border space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  Contact &amp; Privacy Preferences
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Contact Email" htmlFor="pref-email">
                    <Input
                      id="pref-email"
                      type="email"
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                      disabled={saving}
                    />
                  </Field>
                  <Field label="Contact Phone" htmlFor="pref-phone">
                    <Input
                      id="pref-phone"
                      type="tel"
                      value={form.contactPhone}
                      onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                      disabled={saving}
                    />
                  </Field>
                </div>

                <div className="space-y-3 rounded-2xl bg-secondary/50 p-4">
                  <label className="flex items-center justify-between text-sm cursor-pointer">
                    <div>
                      <span className="font-medium text-foreground">
                        Allow buyers to contact via email
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Shows email on listings when contact preference is Email.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.showEmail}
                      onChange={(e) => setForm({ ...form, showEmail: e.target.checked })}
                      className="h-4 w-4 rounded accent-[var(--primary)]"
                      disabled={saving}
                    />
                  </label>

                  <div className="h-px bg-border" />

                  <label className="flex items-center justify-between text-sm cursor-pointer">
                    <div>
                      <span className="font-medium text-foreground">
                        Allow buyers to contact via phone
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Shows mobile number on listings when contact preference is Phone.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.showPhone}
                      onChange={(e) => setForm({ ...form, showPhone: e.target.checked })}
                      className="h-4 w-4 rounded accent-[var(--primary)]"
                      disabled={saving}
                    />
                  </label>
                </div>
              </div>

              <div className="pt-3">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Saving changes...
                    </span>
                  ) : (
                    "Save Profile Changes"
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <Card className="p-5 text-center">
            <span className="gradient-primary mx-auto flex h-16 w-16 items-center justify-center rounded-2xl font-display text-xl font-bold text-primary-foreground shadow-glow">
              {initialsOf(currentName)}
            </span>
            <h3 className="mt-3 text-base font-semibold text-foreground">{currentName}</h3>
            <p className="text-xs text-muted-foreground">
              {form.course ? form.course : "Student"}{" "}
              {form.year ? `· ${form.year.replace("_", " ")}` : ""}
            </p>
            <div className="mt-3 flex justify-center">
              <VerificationBadge
                status={college?.is_verified ? "verified" : state.verification || "pending"}
              />
            </div>

            {/* Profile Strength Progress Bar */}
            <div className="mt-5 text-left border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Profile Strength
                </span>
                <span className="text-primary font-bold">{completionPercentage}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
                  style={{ width: `${Math.min(100, Math.max(0, completionPercentage))}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {completionPercentage === 100
                  ? "Great job! Your profile is 100% complete."
                  : "Add your college, skills, and resume to reach 100%."}
              </p>
            </div>

            <div className="mt-5 border-t border-border pt-4 text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Affiliated Campus
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {college ? college.name : "No campus chosen"}
              </p>
              {college ? (
                <p className="text-xs text-muted-foreground">
                  {college.city}, {college.state}
                </p>
              ) : null}

              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-full"
                onClick={() => setEditingCollege(!editingCollege)}
              >
                <GraduationCap className="h-4 w-4" /> {editingCollege ? "Cancel" : "Change Campus"}
              </Button>

              {editingCollege ? (
                <div className="mt-3 space-y-3 rounded-xl border border-border bg-secondary/50 p-3">
                  <CollegeSelector
                    state={selCollege.state}
                    city={selCollege.city}
                    collegeId={selCollege.collegeId}
                    onChange={setSelCollege}
                  />
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      if (selCollege.collegeId) {
                        navigate({ to: "/verify-college" });
                      } else {
                        toast.error("Please select a college.");
                      }
                    }}
                  >
                    Continue to verification
                  </Button>
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-foreground">Account Actions</h3>
            <div className="mt-3 space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start text-foreground"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
              <Button
                variant="danger"
                className="w-full justify-start"
                onClick={() => setResetDialogOpen(true)}
              >
                <RotateCcw className="h-4 w-4" /> Clear cached demo data
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        title="Reset demo data"
        message="This will clear your local cached state and redirect to the homepage."
        confirmLabel="Reset cache"
        danger
        onConfirm={handleResetData}
      />
    </div>
  );
}
