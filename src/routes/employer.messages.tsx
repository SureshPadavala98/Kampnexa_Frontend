import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageContainer";
import { MessagesView } from "@/components/MessagesView";

export const Route = createFileRoute("/employer/messages")({
  validateSearch: (search: Record<string, unknown>): { c?: string } => ({
    c: typeof search.c === "string" && search.c ? search.c : undefined,
  }),
  head: () => ({ meta: [{ title: "Messages — Kampnexa for Employers" }] }),
  component: EmployerMessagesPage,
});

function EmployerMessagesPage() {
  const { c } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Conversations with applicants about their applications."
      />
      <MessagesView
        portal="employer"
        initialConversationId={c}
        onSelect={(id) => navigate({ to: "/employer/messages", search: { c: id }, replace: true })}
      />
    </div>
  );
}
