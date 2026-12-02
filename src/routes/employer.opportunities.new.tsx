import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { OpportunityForm } from "@/components/OpportunityForm";
import { createEmployerOpportunity } from "@/services/employerService";
import { errorMessage, fieldErrors } from "@/lib/apiClient";

export const Route = createFileRoute("/employer/opportunities/new")({
  head: () => ({ meta: [{ title: "Post an opportunity — Kampnexa" }] }),
  component: NewOpportunityPage,
});

function NewOpportunityPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <Link
        to="/employer/opportunities"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to opportunities
      </Link>
      <PageHeader
        title="Post an opportunity"
        description="Reach verified college students. Clear, specific postings get better applicants."
      />
      <OpportunityForm
        submitting={submitting}
        serverErrors={serverErrors}
        onSubmit={async (payload) => {
          setSubmitting(true);
          setServerErrors({});
          try {
            const res = await createEmployerOpportunity(payload);
            toast.success(res.message);
            navigate({
              to: "/employer/opportunities/$opportunityId",
              params: { opportunityId: res.opportunity.id },
            });
          } catch (err) {
            const perField = fieldErrors(err);
            setServerErrors(perField);
            toast.error(
              Object.keys(perField).length
                ? "Please fix the highlighted fields."
                : errorMessage(err, "Couldn't save."),
            );
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </div>
  );
}
