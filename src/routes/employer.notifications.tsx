import { createFileRoute } from "@tanstack/react-router";
import { NotificationsView } from "@/components/NotificationsView";

export const Route = createFileRoute("/employer/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Kampnexa for Employers" }] }),
  component: () => <NotificationsView homePath="/employer/dashboard" />,
});
