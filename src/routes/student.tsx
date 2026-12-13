import { createFileRoute } from "@tanstack/react-router";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { NOINDEX } from "@/lib/seo";

export const Route = createFileRoute("/student")({
  head: () => ({ meta: [NOINDEX] }),
  component: StudentLayout,
});
