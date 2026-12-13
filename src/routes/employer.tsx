import { createFileRoute } from "@tanstack/react-router";
import { EmployerLayout } from "@/components/layout/EmployerLayout";
import { NOINDEX } from "@/lib/seo";

export const Route = createFileRoute("/employer")({
  head: () => ({ meta: [NOINDEX] }),
  component: EmployerLayout,
});
