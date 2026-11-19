import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  User,
  ShieldCheck,
  Mail,
  Phone,
  GraduationCap,
  Sparkles,
  LogOut,
  RotateCcw,
  Check,
  Plus,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import { Card } from "@/components/ui/kampnexa-badge";
import { VerificationBadge, DemoNote } from "@/components/StatusBadges";
import { ConfirmDialog } from "@/components/ui/Modal";
import { collegeById, collegeShortName } from "@/data/colleges";
import { CollegeSelector } from "@/components/CollegeSelector";
import { saveProfile, updatePrivacy, signOut, clearAllDemoData } from "@/services/authService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { initialsOf } from "@/utils/format";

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

const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "5th year", "Postgraduate"];

function ProfilePage() {
  const state = useKampnexa();
  const navigate = useNavigate();

  const college = state.collegeId ? collegeById(state.collegeId) : null;
  const currentName = state.profile?.fullName || state.user?.name || "Demo Student";

  const [form, setForm] = useState({
    fullName: currentName,
    course: state.profile?.course || "B.Tech Computer Science",
    year: state.profile?.year || "3rd year",
    graduationYear: state.profile?.graduationYear || "2027",
    contactEmail: state.profile?.contactEmail || state.user?.email || "demo.student@kampnexa.in",
    contactPhone: state.profile?.contactPhone || state.user?.phone || "+91 98765 43210",
    showEmail: state.profile?.showEmail ?? true,
    showPhone: state.profile?.showPhone ?? false,
  });

  const [skills, setSkills] = useState<string[]>(
    state.profile?.skills && state.profile.skills.length > 0
      ? state.profile.skills
      : ["React", "Python", "Problem Solving", "Git"],
  );
  const [newSkill, setNewSkill] = useState("");
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState(false);
  const [selCollege, setSelCollege] = useState({
    state: college?.state || "",
    city: college?.city || "",
    collegeId: state.collegeId || "",
  });

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.fullName.trim().length < 3) {
      toast.error("Please enter a valid full name.");
      return;
    }

    saveProfile({
      fullName: form.fullName.trim(),
      course: form.course.trim(),
      year: form.year,
      graduationYear: form.graduationYear,
      skills,
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      showEmail: form.showEmail,
      showPhone: form.showPhone,
    });

    toast.success("Profile changes saved to demo state.");
  };

  const handleSignOut = () => {
    signOut();
    toast.info("Signed out of session.");
    navigate({ to: "/" });
  };

  const handleResetData = () => {
    clearAllDemoData();
    setResetDialogOpen(false);
    toast.success("Demo state reset to original defaults.");
    navigate({ to: "/" });
  };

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
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Course / Branch" htmlFor="profile-course" required>
                  <Input
                    id="profile-course"
                    value={form.course}
                    onChange={(e) => setForm({ ...form, course: e.target.value })}
                  />
                </Field>
                <Field label="Academic Year" htmlFor="profile-year" required>
                  <Select
                    id="profile-year"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Graduation Year" htmlFor="profile-grad" required>
                <Input
                  id="profile-grad"
                  value={form.graduationYear}
                  maxLength={4}
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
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
                      key={s}
                      className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(s)}
                        className="rounded p-0.5 hover:bg-muted hover:text-destructive"
                        aria-label={`Remove skill ${s}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    placeholder="Add a skill (e.g. Figma, SQL, React)"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    className="max-w-xs"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAddSkill}>
                    <Plus className="h-4 w-4" /> Add
                  </Button>
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit">Save Profile</Button>
              </div>
            </form>
          </Card>

          {/* Privacy & Contact Settings */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Privacy &amp; Contact Preferences
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Control what buyers and employers see. Kampnexa masks details by default.
            </p>

            <div className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact Email" htmlFor="pref-email">
                  <Input
                    id="pref-email"
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  />
                </Field>
                <Field label="Contact Phone" htmlFor="pref-phone">
                  <Input
                    id="pref-phone"
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  />
                </Field>
              </div>

              <div className="space-y-3 rounded-2xl bg-secondary/50 p-4">
                <label className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-foreground">
                      Allow buyers to contact via email
                    </span>
                    <p className="text-xs text-muted-foreground">
                      Shows masked email on listings when contact preference is Email.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.showEmail}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setForm({ ...form, showEmail: val });
                      updatePrivacy(val, form.showPhone);
                    }}
                    className="h-4 w-4 rounded accent-[var(--primary)]"
                  />
                </label>

                <div className="h-px bg-border" />

                <label className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-foreground">
                      Allow buyers to contact via phone
                    </span>
                    <p className="text-xs text-muted-foreground">
                      Shows masked mobile number on listings when contact preference is Phone.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.showPhone}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setForm({ ...form, showPhone: val });
                      updatePrivacy(form.showEmail, val);
                    }}
                    className="h-4 w-4 rounded accent-[var(--primary)]"
                  />
                </label>
              </div>
            </div>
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
              {form.course} · {form.year}
            </p>
            <div className="mt-3 flex justify-center">
              <VerificationBadge status={state.verification} />
            </div>

            <div className="mt-6 border-t border-border pt-4 text-left">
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
                <LogOut className="h-4 w-4" /> Sign out of demo
              </Button>
              <Button
                variant="danger"
                className="w-full justify-start"
                onClick={() => setResetDialogOpen(true)}
              >
                <RotateCcw className="h-4 w-4" /> Reset demo state
              </Button>
            </div>
          </Card>

          <DemoNote>Profile changes are saved to your browser session localStorage.</DemoNote>
        </div>
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        title="Reset demo data"
        message="This will reset all your saved items, local listings, profile changes, and demo applications to the initial template defaults."
        confirmLabel="Reset all"
        danger
        onConfirm={handleResetData}
      />
    </div>
  );
}
