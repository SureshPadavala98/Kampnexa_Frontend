import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageContainer";
import { MessagesView } from "@/components/MessagesView";

export const Route = createFileRoute("/student/messages")({
  validateSearch: (search: Record<string, unknown>): { c?: string } => ({
    c: typeof search.c === "string" && search.c ? search.c : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Messages — Kampnexa" },
      { name: "description", content: "Chat with buyers, sellers and employers on Kampnexa." },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { c } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Chats with buyers, sellers and employers. Meet on campus and never pay in advance."
      />
      <MessagesView
        portal="student"
        initialConversationId={c}
        onSelect={(id) => navigate({ to: "/student/messages", search: { c: id }, replace: true })}
      />
    </div>
  );
}
