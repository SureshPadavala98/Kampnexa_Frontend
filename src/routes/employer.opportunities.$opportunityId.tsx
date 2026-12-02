import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Trash2, Loader2, Users, XCircle, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { Skeleton } from "@/components/ui/kampnexa-skeleton";
import { ConfirmDialog } from "@/components/ui/Modal";
import { OpportunityStatusBadge } from "@/components/StatusBadges";
import { OpportunityForm } from "@/components/OpportunityForm";
import { ApplicantRow } from "@/components/ApplicantRow";
import {
  getEmployerOpportunity,
  updateEmployerOpportunity,
  deleteEmployerOpportunity,
  getEmployerApplications,
  type EmployerApplication,
  type EmployerOpportunity,
  type OpportunityInput,
} from "@/services/employerService";
import { opportunityTypeLabel } from "@/data/types";
import { ApiError, errorMessage, fieldErrors } from "@/lib/apiClient";
import { formatDate } from "@/utils/format";

export const Route = createFileRoute("/employer/opportunities/$opportunityId")({
  head: () => ({ meta: [{ title: "Opportunity — Kampnexa for Employers" }] }),
  component: EmployerOpportunityPage,
});

function EmployerOpportunityPage() {
  const { opportunityId } = Route.useParams();
  const navigate = useNavigate();
  const [opportunity, setOpportunity] = useState<EmployerOpportunity | null>(null);
  const [applicants, setApplicants] = useState<EmployerApplication[] | null>(null);
  const [loadError, setLoadError] = useState<{ notFound: boolean; message: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setOpportunity(null);
    setLoadError(null);
    getEmployerOpportunity(opportunityId)
      .then((o) => active && setOpportunity(o))
      .catch(
        (err) =>
          active &&
          setLoadError({
            notFound: err instanceof ApiError && err.status === 404,
            message: errorMessage(err, "Couldn't load this opportunity."),
          }),
      );
    getEmployerApplications({ opportunity: opportunityId })
      .then((res) => active && setApplicants(res.results))
      .catch(() => active && setApplicants([]));
    return () => {
      active = false;
    };
  }, [opportunityId]);

  if (loadError) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-xl font-bold text-foreground">
          {loadError.notFound ? "Opportunity not found" : "Something went wrong"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{loadError.message}</p>
        <Link
          to="/employer/opportunities"
          className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Back to opportunities
        </Link>
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  const save = async (payload: Partial<OpportunityInput>, successMessage = "Changes saved.") => {
    setSaving(true);
    setServerErrors({});
    try {
      const updated = await updateEmployerOpportunity(opportunity.id, payload);
      setOpportunity(updated);
      setEditing(false);
      toast.success(successMessage);
    } catch (err) {
      const perField = fieldErrors(err);
      setServerErrors(perField);
      const first = Object.values(perField)[0];
      toast.error(first ?? errorMessage(err, "Couldn't save changes."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      const res = await deleteEmployerOpportunity(opportunity.id);
      toast.success(res.message);
      navigate({ to: "/employer/opportunities" });
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't delete this opportunity."));
    } finally {
      setDeleteOpen(false);
    }
  };

  const isLive = opportunity.status === "active";

  return (
    <div className="space-y-6">
      <Link
        to="/employer/opportunities"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> All opportunities
      </Link>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-foreground">{opportunity.title}</h1>
              <OpportunityStatusBadge opportunity={opportunity} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {opportunityTypeLabel(opportunity.type)} · {opportunity.work_mode}
              {opportunity.location ? ` · ${opportunity.location}` : ""}
              {opportunity.deadline
                ? ` · closes ${formatDate(opportunity.deadline)}`
                : " · rolling"}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-foreground">
              <Users className="h-4 w-4 text-muted-foreground" aria-hidden />
              {opportunity.applications_count} applicants
              {opportunity.new_applications_count
                ? ` (${opportunity.new_applications_count} new)`
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {opportunity.status === "draft" ? (
              <Button
                size="sm"
                disabled={saving}
                onClick={() => save({ status: "active" }, "Published.")}
              >
                <PlayCircle className="h-4 w-4" /> Publish
              </Button>
            ) : isLive ? (
              <Button
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => save({ status: "closed" }, "Applications closed.")}
              >
                <XCircle className="h-4 w-4" /> Close applications
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => save({ status: "active" }, "Reopened.")}
              >
                <PlayCircle className="h-4 w-4" /> Reopen
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setEditing((e) => !e)}>
              <Pencil className="h-4 w-4" /> {editing ? "Cancel edit" : "Edit"}
            </Button>
            <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>
        {saving && !editing ? (
          <Loader2 className="mt-3 h-4 w-4 animate-spin text-muted-foreground" />
        ) : null}
      </Card>

      {editing ? (
        <OpportunityForm
          key={opportunity.updated_at}
          initial={opportunity}
          isEdit
          submitting={saving}
          serverErrors={serverErrors}
          onSubmit={({ status: _status, ...rest }) => save(rest)}
        />
      ) : (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Applicants</h2>
          {applicants === null ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : applicants.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {opportunity.status === "draft"
                ? "Publish this opportunity so students can apply."
                : "No applications yet."}
            </p>
          ) : (
            applicants.map((a) => (
              <ApplicantRow key={a.id} application={a} showOpportunity={false} />
            ))
          )}
        </section>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete opportunity"
        message={
          opportunity.applications_count
            ? "This opportunity has applicants, so it will be closed instead of deleted. Applicants keep their history."
            : "Delete this opportunity? This can't be undone."
        }
        confirmLabel={opportunity.applications_count ? "Close it" : "Delete"}
        danger
        onConfirm={remove}
      />
    </div>
  );
}
