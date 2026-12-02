import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { Select, Textarea } from "@/components/ui/kampnexa-input";
import { Skeleton } from "@/components/ui/kampnexa-skeleton";
import { ApplicationStatusBadge } from "@/components/StatusBadges";
import {
  getEmployerApplication,
  updateEmployerApplication,
  type EmployerApplication,
} from "@/services/employerService";
import { startApplicationChat } from "@/services/chatService";
import { ACADEMIC_YEARS } from "@/types/student";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/data/types";
import { ApiError, errorMessage } from "@/lib/apiClient";
import { formatDateTime, initialsOf } from "@/utils/format";

export const Route = createFileRoute("/employer/applications/$applicationId")({
  head: () => ({ meta: [{ title: "Applicant — Kampnexa for Employers" }] }),
  component: ApplicationReviewPage,
});

function ApplicationReviewPage() {
  const { applicationId } = Route.useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState<EmployerApplication | null>(null);
  const [loadError, setLoadError] = useState<{ notFound: boolean; message: string } | null>(null);
  const [notes, setNotes] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);

  useEffect(() => {
    let active = true;
    setApp(null);
    setLoadError(null);
    getEmployerApplication(applicationId)
      .then((a) => {
        if (!active) return;
        setApp(a);
        setNotes(a.employer_notes || "");
      })
      .catch(
        (err) =>
          active &&
          setLoadError({
            notFound: err instanceof ApiError && err.status === 404,
            message: errorMessage(err, "Couldn't load this application."),
          }),
      );
    return () => {
      active = false;
    };
  }, [applicationId]);

  if (loadError) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-bold text-foreground">
          {loadError.notFound ? "Application not found" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {loadError.notFound ? "It may have been withdrawn by the student." : loadError.message}
        </p>
        <Link
          to="/employer/applications"
          className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Back to applicants
        </Link>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  const a = app.applicant;
  const yearLabel =
    ACADEMIC_YEARS.find((y) => y.value === a.academic_year)?.label ?? a.academic_year;

  const changeStatus = async (status: ApplicationStatus) => {
    if (status === app.status) return;
    setSavingStatus(true);
    try {
      const updated = await updateEmployerApplication(app.id, { status });
      setApp(updated);
      toast.success("Status updated. The student has been notified.");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't update the status."));
    } finally {
      setSavingStatus(false);
    }
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      const updated = await updateEmployerApplication(app.id, { employer_notes: notes });
      setApp(updated);
      toast.success("Notes saved.");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't save notes."));
    } finally {
      setSavingNotes(false);
    }
  };

  const message = async () => {
    setOpeningChat(true);
    try {
      const conversationId = await startApplicationChat(app.id);
      navigate({ to: "/employer/messages", search: { c: conversationId } });
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't open the chat."));
    } finally {
      setOpeningChat(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/employer/applications"
        search={{ opportunity: app.opportunity.id }}
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Applicants for {app.opportunity.title}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-start gap-4">
              <span className="gradient-primary flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-primary-foreground">
                {initialsOf(a.name)}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="flex items-center gap-2 text-xl font-bold text-foreground">
                  {a.name}
                  {a.is_college_verified ? (
                    <span title="College verified">
                      <BadgeCheck className="h-5 w-5 text-success" aria-hidden />
                    </span>
                  ) : null}
                </h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Applied for <strong className="text-foreground">{app.opportunity.title}</strong> ·{" "}
                  {formatDateTime(app.applied_at)}
                </p>
                <div className="mt-2">
                  <ApplicationStatusBadge status={app.status} />
                </div>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 rounded-2xl bg-secondary/60 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">College</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground">
                  <GraduationCap className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  {a.college ? `${a.college.name}, ${a.college.city}` : "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Course</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {[a.course, yearLabel, a.graduation_year ? `Class of ${a.graduation_year}` : null]
                    .filter(Boolean)
                    .join(" · ") || "Not provided"}
                </dd>
              </div>
              {a.email ? (
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${a.email}`}
                      className="flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      <Mail className="h-4 w-4" aria-hidden /> {a.email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {a.phone ? (
                <div>
                  <dt className="text-xs text-muted-foreground">Phone</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`tel:${a.phone}`}
                      className="flex items-center gap-1.5 font-medium text-primary hover:underline"
                    >
                      <Phone className="h-4 w-4" aria-hidden /> {a.phone}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>

            {a.skills.length ? (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {a.skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {app.notes ? (
              <div className="mt-5 rounded-xl border border-border p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Note from applicant
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">
                  {app.notes}
                </p>
              </div>
            ) : null}
          </Card>

          <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-5 w-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {app.resume_name || "Resume"}
                </p>
                <p className="text-xs text-muted-foreground">Submitted with this application</p>
              </div>
            </div>
            {app.resume_url ? (
              <a
                href={app.resume_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                <Download className="h-4 w-4" /> Open resume
              </a>
            ) : (
              <span className="text-xs text-muted-foreground">No resume attached</span>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-semibold text-foreground">Status</h2>
            <Select
              aria-label="Application status"
              value={app.status}
              disabled={savingStatus}
              onChange={(e) => changeStatus(e.target.value as ApplicationStatus)}
            >
              {APPLICATION_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
            <p className="text-xs text-muted-foreground">
              {savingStatus ? "Saving…" : "The student is notified whenever you change the status."}
            </p>
            <Button className="w-full" variant="outline" onClick={message} disabled={openingChat}>
              {openingChat ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MessageCircle className="h-4 w-4" />
              )}
              Message applicant
            </Button>
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-semibold text-foreground">Private notes</h2>
            <Textarea
              rows={5}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Only your team sees these notes."
              aria-label="Private notes"
            />
            <Button
              size="sm"
              onClick={saveNotes}
              disabled={savingNotes || notes === (app.employer_notes || "")}
            >
              {savingNotes ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save notes
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
