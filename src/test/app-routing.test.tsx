import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

describe("App routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it("matches a page for / instead of falling back to not found", () => {
    const matches = router.matchRoutes("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    expect(matches.at(-1)?.routeId).toBe("/");
  });

  const routesToTest = [
    { path: "/login", expectedId: "/login" },
    { path: "/signup", expectedId: "/signup" },
    { path: "/verify-college", expectedId: "/verify-college" },
    { path: "/complete-profile", expectedId: "/complete-profile" },
    { path: "/student/dashboard", expectedId: "/student/dashboard" },
    { path: "/student/marketplace", expectedId: "/student/marketplace" },
    { path: "/student/opportunities", expectedId: "/student/opportunities" },
    { path: "/student/applications", expectedId: "/student/applications" },
    { path: "/student/resume", expectedId: "/student/resume" },
    { path: "/student/saved", expectedId: "/student/saved" },
    { path: "/student/sell", expectedId: "/student/sell" },
    { path: "/student/profile", expectedId: "/student/profile" },
    { path: "/student/messages", expectedId: "/student/messages" },
    { path: "/student/notifications", expectedId: "/student/notifications" },
    { path: "/forgot-password", expectedId: "/forgot-password" },
    { path: "/employer/dashboard", expectedId: "/employer/dashboard" },
    { path: "/employer/opportunities", expectedId: "/employer/opportunities" },
    { path: "/employer/opportunities/new", expectedId: "/employer/opportunities/new" },
    {
      path: "/employer/opportunities/3f1c2b9a-0000-4000-8000-000000000001",
      expectedId: "/employer/opportunities/$opportunityId",
    },
    { path: "/employer/applications", expectedId: "/employer/applications" },
    {
      path: "/employer/applications/3f1c2b9a-0000-4000-8000-000000000002",
      expectedId: "/employer/applications/$applicationId",
    },
    { path: "/employer/messages", expectedId: "/employer/messages" },
    { path: "/employer/notifications", expectedId: "/employer/notifications" },
    { path: "/employer/profile", expectedId: "/employer/profile" },
  ];

  routesToTest.forEach(({ path, expectedId }) => {
    it(`matches route for ${path}`, () => {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
      expect(matches.at(-1)?.routeId).toBe(expectedId);
    });
  });
});
