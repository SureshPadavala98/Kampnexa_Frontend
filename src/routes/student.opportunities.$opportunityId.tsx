import { createFileRoute, Link } from "@tanstack/react-router";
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
  Globe,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { CompanyLogo } from "@/components/CompanyLogo";
import { ProfileGateNotice } from "@/components/ProfileGate";
import { profileGapFromError, type ProfileGap } from "@/lib/profileGap";
import { getStudentProfile } from "@/services/profileService";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { Modal } from "@/components/ui/Modal";
import { opportunityTypeLabel, type Opportunity } from "@/data/types";
import {
  getOpportunityById,
  toggleSaveOpportunity,
  applyToOpportunity,
} from "@/services/opportunityService";
import { Skeleton } from "@/components/ui/kampnexa-skeleton";
import { useStudentAction } from "@/hooks/useStudentAction";
import { ApiError, errorMessage } from "@/lib/apiClient";
import { getResume, validateResumeFile } from "@/services/resumeService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { formatDate, daysUntil, formatCompactINR } from "@/utils/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/opportunities/$opportunityId")({
  head: () => ({
    meta: [
      { title: "Opportunity — Kampnexa" },
      {
        name: "description",
        content: "View this opportunity on Kampnexa: role, skills, compensation and how to apply.",
      },
    ],
  }),
  component: OpportunityDetailPage,
});

function OpportunityDetailPage() {
  const { opportunityId } = Route.useParams();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loadError, setLoadError] = useState<{ notFound: boolean; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    setOpportunity(null);
    setLoadError(null);
    getOpportunityById(opportunityId)
      .then((o) => active && setOpportunity(o))
      .catch((err) => {
        if (!active) return;
        setLoadError({
          notFound: err instanceof ApiError && err.status === 404,
          message: errorMessage(err, "Couldn't load this opportunity."),
        });
      });
    return () => {
      active = false;
    };
  }, [opportunityId]);

  if (loadError) {
    return (
      <PageContainer className="py-20 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          {loadError.notFound ? "Opportunity not found" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {loadError.notFound
            ? "This opportunity may have closed or the link is incorrect."
            : loadError.message}
        </p>
        <Link
          to="/student/opportunities"
          className="mt-6 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Back to opportunities
        </Link>
      </PageContainer>
    );
  }

  if (!opportunity) {
    return (
      <PageContainer className="max-w-4xl">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-8">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </PageContainer>
    );
  }

  return <OpportunityDetail opportunity={opportunity} />;
}

function OpportunityDetail({ opportunity }: { opportunity: Opportunity }) {
  const state = useKampnexa();
  const ensureStudent = useStudentAction();
  const [saved, setSaved] = useState<boolean>(opportunity.isSaved);
  const [applied, setApplied] = useState<boolean>(opportunity.hasApplied);
  const accepting = opportunity.isAcceptingApplications !== false;

  const [applyOpen, setApplyOpen] = useState(false);
  const [noResumeConfirm, setNoResumeConfirm] = useState(false);
  const [notes, setNotes] = useState("");
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [useProfileResume, setUseProfileResume] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gap, setGap] = useState<ProfileGap | null>(null);
  const [gapOpen, setGapOpen] = useState(false);
  const isExternal = opportunity.applyMode === "external" && Boolean(opportunity.externalApplyUrl);
  const isStudent = state.user?.role === "STUDENT";

  // Sync profile resume on mount if missing in client store, and learn whether the
  // profile is complete enough (100%) to apply.
  useEffect(() => {
    if (!isStudent) return;
    let active = true;
    getResume().catch(() => null);
    getStudentProfile()
      .then((p) => {
        if (!active) return;
        const missing = p.profile_missing_fields ?? [];
        setGap(
          missing.length || p.profile_completion_percentage < 100
            ? { percentage: p.profile_completion_percentage, missing }
            : null,
        );
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [isStudent]);

  const deadlineDays = opportunity.deadline
    ? daysUntil(opportunity.deadline)
    : Number.POSITIVE_INFINITY;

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
    if (applied || !accepting) return;
    if (!ensureStudent()) return;
    if (gap) {
      setGapOpen(true);
      return;
    }
    if (isExternal) {
      window.open(opportunity.externalApplyUrl, "_blank", "noopener,noreferrer");
      return;
    }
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
    } catch (err) {
      const missing = profileGapFromError(err);
      if (missing) {
        setGap(missing);
        setApplyOpen(false);
        setGapOpen(true);
      } else {
        toast.error(errorMessage(err, "Failed to submit application. Please try again."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSave = async () => {
    if (!ensureStudent()) return;
    setSaving(true);
    try {
      const isSaved = await toggleSaveOpportunity(opportunity.id);
      setSaved(isSaved);
      toast.success(isSaved ? "Saved opportunity." : "Removed from saved.");
    } catch (err) {
      toast.error(errorMessage(err));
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
          <CompanyLogo
            company={opportunity.company}
            logoUrl={opportunity.companyLogoUrl}
            className="h-14 w-14 rounded-2xl text-lg"
          />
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
                <Badge tone="warning" className="h-auto whitespace-normal py-0.5 text-left">
                  Employer not yet verified — review carefully
                </Badge>
              )}
              {applied ? (
                <Badge
                  tone="neutral"
                  className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> You applied ✓
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {opportunity.match ? (
          <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden /> Your resume match
              </p>
              <span className="font-display text-lg font-bold text-primary">
                {opportunity.match.percentage}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="gradient-primary h-full rounded-full"
                style={{ width: `${opportunity.match.percentage}%` }}
              />
            </div>
            {opportunity.match.matched_skills.length ? (
              <p className="mt-2 text-xs text-muted-foreground">
                You have: {opportunity.match.matched_skills.join(", ")}
              </p>
            ) : null}
            {opportunity.match.missing_skills.length ? (
              <p className="mt-1 text-xs text-muted-foreground">
                To learn: {opportunity.match.missing_skills.join(", ")}
              </p>
            ) : null}
          </div>
        ) : null}

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-secondary/60 p-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Location</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-foreground">
              <MapPin className="h-3.5 w-3.5" aria-hidden />{" "}
              {opportunity.location || (opportunity.workMode === "remote" ? "Remote" : "—")}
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
              {opportunity.deadline ? formatDate(opportunity.deadline) : "Rolling"}
            </dd>
          </div>
        </dl>

        <div className="mt-8 space-y-6 text-sm">
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">About this role</h2>
            <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
              {opportunity.description}
            </p>
          </section>
          {opportunity.companyDescription || opportunity.companyWebsite ? (
            <section>
              <h2 className="mb-2 text-base font-semibold text-foreground">
                About {opportunity.company}
              </h2>
              {opportunity.companyDescription ? (
                <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
                  {opportunity.companyDescription}
                </p>
              ) : null}
              {opportunity.companyWebsite ? (
                <a
                  href={opportunity.companyWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden />{" "}
                  {opportunity.companyWebsite.replace(/^https?:\/\//, "")}
                </a>
              ) : null}
            </section>
          ) : null}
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
          {opportunity.applicationRequirements.length > 0 ? (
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
          ) : null}
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" aria-hidden /> Posted {formatDate(opportunity.postedAt)}
            {opportunity.deadline
              ? ` · Apply by ${formatDate(opportunity.deadline)}`
              : " · Rolling applications"}
            {deadlineDays >= 0 && deadlineDays < 7 ? (
              <strong className="text-destructive">— closing soon!</strong>
            ) : null}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" disabled={applied || !accepting} onClick={openApply}>
            {applied ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Application Submitted
              </>
            ) : !accepting ? (
              "Applications closed"
            ) : isExternal ? (
              <>
                <ExternalLink className="h-4 w-4" aria-hidden /> Apply on company site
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

      {isExternal && accepting && !applied ? (
        <p className="mt-3 text-xs text-muted-foreground">
          This employer takes applications on their own website. You'll be taken there in a new tab.
        </p>
      ) : null}

      {/* Complete-profile prompt */}
      <Modal open={gapOpen} onClose={() => setGapOpen(false)} title="Complete your profile first">
        {gap ? <ProfileGateNotice gap={gap} action="apply" /> : null}
      </Modal>

      {/* No-resume prompt */}
      <Modal
        open={noResumeConfirm}
        onClose={() => setNoResumeConfirm(false)}
        title="Add a resume first"
      >
        <p className="text-sm text-muted-foreground">
          Recruiters require an active resume to review your application. Upload your PDF or DOCX
          resume once to apply to any opportunity seamlessly.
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
                <p className="mt-1 text-xs text-muted-foreground">
                  Select a resume file (PDF, DOC, DOCX up to 5MB)
                </p>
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
              maxLength={2000}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Highlight relevant projects, portfolio links, or why you're a standout fit..."
              className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {opportunity.applicationRequirements.length > 0 ? (
            <div className="rounded-lg bg-secondary/40 p-3">
              <p className="text-xs font-medium text-muted-foreground">Required checklist:</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-muted-foreground">
                {opportunity.applicationRequirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" disabled={submitting} onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button disabled={submitting || (!state.resume && !customFile)} onClick={handleApply}>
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
