import { createFileRoute, redirect } from "@tanstack/react-router";
import { StudentLayout } from "@/components/layout/StudentLayout";

export const Route = createFileRoute("/student")({
  beforeLoad: () => {
    throw redirect({ to: "/student/dashboard" });
  },
  component: StudentLayout,
});
