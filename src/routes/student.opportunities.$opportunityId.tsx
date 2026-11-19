import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Heart,
  MapPin,
  Clock3,
  Wallet,
  CalendarClock,
  BadgeCheck,
  FileText,
  Send,
  Loader2,
  Upload,
  CheckCircle2,
} from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { Modal } from "@/components/ui/Modal";
import { opportunityTypeLabel, type Opportunity } from "@/data/types";
import {
  opportunityById,
  getOpportunityById,
  toggleSaveOpportunity,
  applyToOpportunity,
  hasApplied,
} from "@/services/opportunityService";
import { backendOpportunityToFrontend } from "@/types/opportunity";
import { getResume, validateResumeFile } from "@/services/resumeService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { formatDate, daysUntil, initialsOf, formatCompactINR } from "@/utils/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/opportunities/$opportunityId")({
  loader: async ({ params }) => {
    try {
      const backendDetail = await getOpportunityById(params.opportunityId);
      return {
        opportunityId: params.opportunityId,
        initialOpportunity: backendOpportunityToFrontend(backendDetail),
        initialSaved: Boolean(backendDetail.is_saved),
        initialApplied: Boolean(backendDetail.has_applied),
      };
    } catch {
      const mock = opportunityById(params.opportunityId);
      if (!mock) throw notFound();
      return {
        opportunityId: params.opportunityId,
        initialOpportunity: mock,
        initialSaved: false,
        initialApplied: false,
      };
    }
  },
  head: () => ({
    meta: [
      { title: "Opportunity — Kampnexa" },
      {
        name: "description",
        content: "View this opportunity on Kampnexa: role, skills, compensation and how to apply.",
      },
      { property: "og:title", content: "Opportunity — Kampnexa" },
      { property: "og:description", content: "View this opportunity on Kampnexa." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: OpportunityDetailPage,
  notFoundComponent: () => (
    <PageContainer className="py-20 text-center">
      <h1 className="text-2xl font-bold text-foreground">Opportunity not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This opportunity may have closed or the link is incorrect.
      </p>
      <Link
        to="/student/opportunities"
        className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Back to opportunities
      </Link>
    </PageContainer>
  ),
});

function OpportunityDetailPage() {
  const { initialOpportunity, initialSaved, initialApplied } = Route.useLoaderData();
  const [opportunity] = useState<Opportunity>(initialOpportunity);
  const state = useKampnexa();

  const [saved, setSaved] = useState<boolean>(
    initialSaved || state.savedOpportunities.includes(opportunity.id),
  );
  const [applied, setApplied] = useState<boolean>(
    initialApplied ||
      hasApplied(opportunity.id) ||
      state.applications.some((a) => a.opportunityId === opportunity.id),
  );

  const [applyOpen, setApplyOpen] = useState(false);
  const [noResumeConfirm, setNoResumeConfirm] = useState(false);
  const [notes, setNotes] = useState("");
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [useProfileResume, setUseProfileResume] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync profile resume on mount if missing in client store
  useEffect(() => {
    if (!state.resume) {
      getResume().catch(() => null);
    }
  }, [state.resume]);

  const deadlineDays = daysUntil(opportunity.deadline);

  const pay = opportunity.prizePool
    ? opportunity.prizePool
    : opportunity.stipendMin != null
      ? `₹${new Intl.NumberFormat("en-IN").format(opportunity.stipendMin)}${
          opportunity.stipendMax && opportunity.stipendMax !== opportunity.stipendMin
            ? ` – ₹${new Intl.NumberFormat("en-IN").format(opportunity.stipendMax)}`
            : ""
        } / month`
      : opportunity.salaryMin != null
        ? `${formatCompactINR(opportunity.salaryMin)}${
            opportunity.salaryMax && opportunity.salaryMax !== opportunity.salaryMin
              ? ` – ${formatCompactINR(opportunity.salaryMax)}`
              : ""
          } per annum`
        : null;

  const openApply = () => {
    if (applied) return;
    if (!state.resume && !customFile) {
      setNoResumeConfirm(true);
      return;
    }
    setApplyOpen(true);
  };

  const handleCustomFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateResumeFile(file);
    if (!check.ok) {
      toast.error(check.error || "Invalid file format.");
      return;
    }
    setCustomFile(file);
    setUseProfileResume(false);
    toast.success(`Selected ${file.name}`);
  };

  const handleApply = async () => {
    setSubmitting(true);
    try {
      await applyToOpportunity(opportunity.id, {
        use_profile_resume: useProfileResume && Boolean(state.resume),
        resume: customFile,
        notes: notes.trim() || undefined,
      });

      setApplied(true);
      setApplyOpen(false);
      toast.success(`Application submitted successfully for “${opportunity.title}”!`);
    } catch (err: any) {
      const msg =
        err?.data?.message ||
        (err?.data?.errors?.detail ? String(err.data.errors.detail) : null) ||
        err?.message ||
        "Failed to submit application. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSave = async () => {
    setSaving(true);
    try {
      const isSaved = await toggleSaveOpportunity(opportunity.id);
      setSaved(isSaved);
      toast.success(isSaved ? "Saved opportunity." : "Removed from saved.");
    } catch {
      const fallback = !saved;
      setSaved(fallback);
      toast.info(fallback ? "Saved opportunity." : "Removed from saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer className="max-w-4xl">
      <Link
        to="/student/opportunities"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to opportunities
      </Link>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start gap-4">
          <span className="gradient-primary flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-primary-foreground">
            {initialsOf(opportunity.company)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-foreground">{opportunity.title}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">{opportunity.company}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="primary">{opportunityTypeLabel(opportunity.type)}</Badge>
              <Badge tone="outline" className="capitalize">
                {opportunity.workMode}
              </Badge>
              {opportunity.verifiedEmployer ? (
                <Badge tone="success">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified employer
                </Badge>
              ) : (
                <Badge tone="warning">Employer not yet verified — review carefully</Badge>
              )}
              {applied ? (
                <Badge tone="neutral" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> You applied ✓
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-secondary/60 p-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Location</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-foreground">
              <MapPin className="h-3.5 w-3.5" aria-hidden /> {opportunity.location}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Compensation</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-foreground">
              <Wallet className="h-3.5 w-3.5" aria-hidden /> {pay ?? "Unpaid / see details"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Duration</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {opportunity.durationMonths
                ? `${opportunity.durationMonths} months`
                : opportunity.type === "job"
                  ? "Full-time"
                  : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Deadline</dt>
            <dd
              className={cn(
                "mt-0.5 inline-flex items-center gap-1 font-medium",
                deadlineDays < 7 ? "text-destructive" : "text-foreground",
              )}
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden />{" "}
              {formatDate(opportunity.deadline)}
            </dd>
          </div>
        </dl>

        <div className="mt-8 space-y-6 text-sm">
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">About this role</h2>
            <p className="leading-relaxed text-muted-foreground">{opportunity.description}</p>
          </section>
          {opportunity.responsibilities.length > 0 ? (
            <section>
              <h2 className="mb-2 text-base font-semibold text-foreground">Responsibilities</h2>
              <ul className="list-inside list-disc space-y-1.5 text-muted-foreground">
                {opportunity.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {opportunity.skills.length > 0 ? (
            <section>
              <h2 className="mb-2 text-base font-semibold text-foreground">Required skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {opportunity.skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          ) : null}
          {opportunity.eligibility ? (
            <section>
              <h2 className="mb-2 text-base font-semibold text-foreground">Eligibility</h2>
              <p className="text-muted-foreground">{opportunity.eligibility}</p>
            </section>
          ) : null}
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">
              Application requirements
            </h2>
            <ul className="space-y-1.5 text-muted-foreground">
              {opportunity.applicationRequirements.map((r) => (
                <li key={r} className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" aria-hidden /> {r}
                </li>
              ))}
            </ul>
          </section>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" aria-hidden /> Posted {formatDate(opportunity.postedAt)}{" "}
            · Apply by {formatDate(opportunity.deadline)}
            {deadlineDays >= 0 && deadlineDays < 7 ? (
              <strong className="text-destructive">— closing soon!</strong>
            ) : null}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" disabled={applied} onClick={openApply}>
            {applied ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Application Submitted
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden /> Apply Now
              </>
            )}
          </Button>
          <Button
            size="lg"
            variant={saved ? "secondary" : "outline"}
            disabled={saving}
            onClick={handleToggleSave}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Heart className={cn("h-4 w-4", saved && "fill-current text-rose-500")} aria-hidden />
            )}
            {saved ? "Saved" : "Save"}
          </Button>
        </div>
      </Card>

      {/* No-resume prompt */}
      <Modal
        open={noResumeConfirm}
        onClose={() => setNoResumeConfirm(false)}
        title="Add a resume first"
      >
        <p className="text-sm text-muted-foreground">
          Recruiters require an active resume to review your application. Upload your PDF or DOCX resume once to apply to any opportunity seamlessly.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setNoResumeConfirm(false);
              setApplyOpen(true);
            }}
          >
            Attach file manually
          </Button>
          <Link
            to="/student/resume"
            className="gradient-primary inline-flex h-10 items-center rounded-xl px-4 text-sm font-medium text-primary-foreground"
            onClick={() => setNoResumeConfirm(false)}
          >
            Upload profile resume
          </Link>
        </div>
      </Modal>

      {/* Apply confirmation modal */}
      <Modal
        open={applyOpen}
        onClose={() => !submitting && setApplyOpen(false)}
        title="Submit your application"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-secondary/60 p-4 text-sm">
            <p className="font-semibold text-foreground">{opportunity.title}</p>
            <p className="text-muted-foreground">
              {opportunity.company} · {opportunity.location} ({opportunity.workMode})
            </p>
          </div>

          {/* Resume Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground">Attached Resume</label>
            {state.resume && useProfileResume ? (
              <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className="truncate font-medium text-foreground">
                    {state.resume.fileName}
                  </span>
                  <span className="text-muted-foreground">
                    ({state.resume.sizeKb ? `${state.resume.sizeKb} KB` : "Uploaded"})
                  </span>
                </div>
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline ml-2 shrink-0"
                  onClick={() => setUseProfileResume(false)}
                >
                  Change file
                </button>
              </div>
            ) : customFile ? (
              <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
                  <span className="truncate font-medium text-foreground">{customFile.name}</span>
                </div>
                {state.resume ? (
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline ml-2 shrink-0"
                    onClick={() => {
                      setCustomFile(null);
                      setUseProfileResume(true);
                    }}
                  >
                    Use profile resume
                  </button>
                ) : (
                  <label className="cursor-pointer text-xs font-medium text-primary hover:underline ml-2 shrink-0">
                    Replace
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="sr-only"
                      onChange={handleCustomFileSelect}
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-4 text-center">
                <Upload className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden />
                <p className="mt-1 text-xs text-muted-foreground">Select a resume file (PDF, DOC, DOCX up to 5MB)</p>
                <label className="mt-2 inline-flex cursor-pointer items-center justify-center rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80">
                  Choose file
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="sr-only"
                    onChange={handleCustomFileSelect}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Notes / Pitch */}
          <div className="space-y-1.5">
            <label htmlFor="pitch-notes" className="text-xs font-semibold text-foreground">
              Note to Recruiter / Cover Pitch (Optional)
            </label>
            <textarea
              id="pitch-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Highlight relevant projects, portfolio links, or why you're a standout fit..."
              className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="rounded-lg bg-secondary/40 p-3">
            <p className="text-xs font-medium text-muted-foreground">Required checklist:</p>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-muted-foreground">
              {opportunity.applicationRequirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => setApplyOpen(false)}
            >
              Cancel
            </Button>
            <Button
              disabled={submitting || (!state.resume && !customFile)}
              onClick={handleApply}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden /> Confirm & Apply
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </PageContainer>
  );
}
