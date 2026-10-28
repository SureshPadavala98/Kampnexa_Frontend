import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/student/index")({
  beforeLoad: () => {
    throw redirect({ to: "/student/dashboard" });
  },
});
