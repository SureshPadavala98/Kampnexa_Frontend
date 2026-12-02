import { createFileRoute } from "@tanstack/react-router";
import { EmployerLayout } from "@/components/layout/EmployerLayout";

export const Route = createFileRoute("/employer")({
  component: EmployerLayout,
});
