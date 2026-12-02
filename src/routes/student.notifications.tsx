import { createFileRoute } from "@tanstack/react-router";
import { NotificationsView } from "@/components/NotificationsView";

export const Route = createFileRoute("/student/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Kampnexa" },
      { name: "description", content: "Updates on your listings, applications and account." },
    ],
  }),
  component: () => <NotificationsView homePath="/student/dashboard" />,
});
