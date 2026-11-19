import { OPPORTUNITIES, SAMPLE_APPLICATIONS } from "@/data/opportunities";
import type { Opportunity, OpportunityType, WorkMode, ApplicationStatus } from "@/data/types";
import { getState, setState } from "./store";
import type { ApplicationRecord } from "./store";

/**
 * Mock opportunities service. Applications created here live only in the local
 * demo store — no employer receives anything until a real backend exists.
 */

export interface OpportunityQuery {
  search?: string;
  types?: OpportunityType[];
  workModes?: WorkMode[];
  location?: string;
  skills?: string[];
  verifiedOnly?: boolean;
  sort?: "newest" | "newest-deadline";
}

export function queryOpportunities(query: OpportunityQuery = {}): Opportunity[] {
  const { search, types, workModes, location, skills, verifiedOnly, sort = "newest" } = query;
  let items = [...OPPORTUNITIES];

  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.company.toLowerCase().includes(q) ||
        o.skills.some((s) => s.toLowerCase().includes(q)) ||
        o.location.toLowerCase().includes(q),
    );
  }
  if (types && types.length > 0) items = items.filter((o) => types.includes(o.type));
  if (workModes && workModes.length > 0)
    items = items.filter((o) => workModes.includes(o.workMode));
  if (location) {
    const q = location.toLowerCase();
    items = items.filter((o) => o.location.toLowerCase().includes(q) || o.workMode === "remote");
  }
  if (skills && skills.length > 0) {
    items = items.filter((o) =>
      skills.some((s) => o.skills.some((os) => os.toLowerCase().includes(s.toLowerCase()))),
    );
  }
  if (verifiedOnly) items = items.filter((o) => o.verifiedEmployer);

  return items.sort((a, b) => {
    if (sort === "newest-deadline")
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
  });
}

export function opportunityById(id: string): Opportunity | undefined {
  return OPPORTUNITIES.find((o) => o.id === id);
}

export function isOpportunitySaved(id: string): boolean {
  return getState().savedOpportunities.includes(id);
}

export function toggleSaveOpportunity(id: string): boolean {
  const saved = getState().savedOpportunities.includes(id);
  setState((prev) => ({
    savedOpportunities: saved
      ? prev.savedOpportunities.filter((x) => x !== id)
      : [...prev.savedOpportunities, id],
  }));
  return !saved;
}

export function hasApplied(opportunityId: string): boolean {
  return getState().applications.some((a) => a.opportunityId === opportunityId);
}

/**
 * Simulates applying: records the application locally with status "applied".
 * Nothing is sent to any employer in this prototype.
 */
export function applyToOpportunity(
  opportunityId: string,
  resumeName: string | null,
): ApplicationRecord {
  const application: ApplicationRecord = {
    id: `a-${Date.now()}`,
    opportunityId,
    resumeName: resumeName ?? "demo (no resume uploaded)",
    appliedAt: new Date().toISOString().slice(0, 10),
    status: "applied",
  };
  setState((prev) => ({ applications: [application, ...prev.applications] }));
  return application;
}

export function applicationsFor(status: ApplicationStatus | "all"): ApplicationRecord[] {
  const apps = getState().applications;
  if (status === "all") return apps;
  return apps.filter((a) => a.status === status);
}

/** Demo data loader used by My Applications so every status can be explored. */
export function loadSampleApplications() {
  const existing = getState().applications;
  if (existing.length > 0) return;
  const now = Date.now();
  const seeded: ApplicationRecord[] = SAMPLE_APPLICATIONS.map((s, i) => ({
    id: `a-seed-${i}`,
    opportunityId: s.opportunityId,
    resumeName: s.resumeName,
    appliedAt: s.appliedAt,
    status: s.status as ApplicationStatus,
    ...({} as Record<string, never>),
  }));
  void now;
  setState({ applications: [...seeded, ...existing] });
}

export function withdrawApplication(applicationId: string) {
  setState((prev) => ({ applications: prev.applications.filter((a) => a.id !== applicationId) }));
}
