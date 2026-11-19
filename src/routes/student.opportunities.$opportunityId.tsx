import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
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
} from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Badge, Card } from "@/components/ui/kampnexa-badge";
import { Modal } from "@/components/ui/Modal";
import { opportunityTypeLabel } from "@/data/types";
import {
  opportunityById,
  toggleSaveOpportunity,
  applyToOpportunity,
  hasApplied,
} from "@/services/opportunityService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { formatDate, daysUntil, initialsOf, formatCompactINR } from "@/utils/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/opportunities/$opportunityId")({
  loader: ({ params }) => {
    if (!opportunityById(params.opportunityId)) throw notFound();
    return { opportunityId: params.opportunityId };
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
  const { opportunityId } = Route.useParams();
  const opportunity = opportunityById(opportunityId)!;
  const state = useKampnexa();
  const [applyOpen, setApplyOpen] = useState(false);
  const [noResumeConfirm, setNoResumeConfirm] = useState(false);

  const saved = state.savedOpportunities.includes(opportunity.id);
  const applied = hasApplied(opportunity.id);
  const deadlineDays = daysUntil(opportunity.deadline);

  const pay = opportunity.prizePool
    ? opportunity.prizePool
    : opportunity.stipendMin != null
      ? `₹${new Intl.NumberFormat("en-IN").format(opportunity.stipendMin)}${opportunity.stipendMax && opportunity.stipendMax !== opportunity.stipendMin ? ` – ₹${new Intl.NumberFormat("en-IN").format(opportunity.stipendMax)}` : ""} / month`
      : opportunity.salaryMin != null
        ? `${formatCompactINR(opportunity.salaryMin)}${opportunity.salaryMax && opportunity.salaryMax !== opportunity.salaryMin ? ` – ${formatCompactINR(opportunity.salaryMax)}` : ""} per annum`
        : null;

  const openApply = () => {
    if (!state.resume) {
      setNoResumeConfirm(true);
      return;
    }
    setApplyOpen(true);
  };

  const confirmApply = () => {
    applyToOpportunity(opportunity.id, state.resume?.fileName ?? null);
    setApplyOpen(false);
    toast.success(
      `Application recorded locally for “${opportunity.title}”. In production the employer would receive it.`,
    );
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
              {applied ? <Badge tone="neutral">You applied ✓</Badge> : null}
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
          <section>
            <h2 className="mb-2 text-base font-semibold text-foreground">Responsibilities</h2>
            <ul className="list-inside list-disc space-y-1.5 text-muted-foreground">
              {opportunity.responsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>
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
            <Send className="h-4 w-4" aria-hidden />{" "}
            {applied ? "Application submitted" : "Apply Now"}
          </Button>
          <Button
            size="lg"
            variant={saved ? "secondary" : "outline"}
            onClick={() => {
              const isSaved = toggleSaveOpportunity(opportunity.id);
              toast.success(isSaved ? "Saved opportunity." : "Removed from saved.");
            }}
          >
            <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden />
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
          Applications need a resume. Upload a PDF, DOC or DOCX once and reuse it for every
          application.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setNoResumeConfirm(false);
              setApplyOpen(true);
            }}
          >
            Continue without resume
          </Button>
          <Link
            to="/student/resume"
            className="gradient-primary inline-flex h-10 items-center rounded-xl px-4 text-sm font-medium text-primary-foreground"
            onClick={() => setNoResumeConfirm(false)}
          >
            Upload resume
          </Link>
        </div>
      </Modal>

      {/* Apply confirmation */}
      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Confirm your application">
        <div className="space-y-4">
          <div className="rounded-xl bg-secondary/60 p-4 text-sm">
            <p className="font-medium text-foreground">{opportunity.title}</p>
            <p className="text-muted-foreground">
              {opportunity.company} · {opportunity.location}
            </p>
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <FileText className="h-3.5 w-3.5" aria-hidden />
              Resume: {state.resume ? state.resume.fileName : "none attached"}
            </p>
          </div>
          <ul className="list-inside list-disc text-xs text-muted-foreground">
            {opportunity.applicationRequirements.map((r) => (
              <li key={r}>Make sure you can provide: {r}</li>
            ))}
          </ul>
          <Button className="w-full" onClick={confirmApply}>
            Submit application (demo)
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Prototype: the application is recorded on this device only — no employer receives
            anything yet.
          </p>
        </div>
      </Modal>
    </PageContainer>
  );
}
