import { api } from "@/lib/apiClient";
import type { Opportunity, OpportunityType, WorkMode, ApplicationStatus } from "@/data/types";
import {
  type BackendApplicationItem,
  type BackendOpportunityDetail,
  type BackendOpportunityItem,
  type ApplyOpportunityPayload,
  type OpportunityFilters,
  backendOpportunityToFrontend,
} from "@/types/opportunity";
import type { PaginatedResponse } from "@/types/marketplace";
import { getState, setState, type ApplicationRecord } from "./store";
import { OPPORTUNITIES, SAMPLE_APPLICATIONS } from "@/data/opportunities";

/** Fetch list of opportunities matching filter criteria from Django backend. */
export async function getOpportunities(
  filters: OpportunityFilters = {},
): Promise<PaginatedResponse<BackendOpportunityItem>> {
  const params = new URLSearchParams();
  if (filters.search) params.append("search", filters.search);
  if (filters.type && filters.type !== "all") params.append("type", filters.type);
  if (filters.work_mode) params.append("work_mode", filters.work_mode);
  if (filters.location) params.append("location", filters.location);
  if (filters.skills) params.append("skills", filters.skills);
  if (filters.verified_only) params.append("verified_only", "true");
  if (filters.sort) params.append("sort", filters.sort);
  if (filters.page) params.append("page", String(filters.page));
  if (filters.page_size) params.append("page_size", String(filters.page_size));

  const qs = params.toString() ? `?${params.toString()}` : "";
  return await api.get<PaginatedResponse<BackendOpportunityItem>>(`/opportunities/${qs}`);
}

/** Fetch detailed information for a single opportunity by ID. */
export async function getOpportunityById(id: string): Promise<BackendOpportunityDetail> {
  const res = await api.get<{ success: boolean; opportunity: BackendOpportunityDetail }>(
    `/opportunities/${id}/`,
  );
  return res.opportunity;
}

/** Toggle save/bookmark status for an opportunity. */
export async function toggleSaveOpportunity(id: string): Promise<boolean> {
  try {
    const res = await api.post<{
      success: boolean;
      is_saved: boolean;
      message: string;
      opportunity_id: string;
    }>(`/opportunities/${id}/save/`);

    setState((prev) => {
      const exists = prev.savedOpportunities.includes(id);
      return {
        savedOpportunities: res.is_saved
          ? exists
            ? prev.savedOpportunities
            : [...prev.savedOpportunities, id]
          : prev.savedOpportunities.filter((oid) => oid !== id),
      };
    });

    return res.is_saved;
  } catch {
    // Local fallback for offline/demo
    let nextSaved = false;
    setState((prev) => {
      const exists = prev.savedOpportunities.includes(id);
      nextSaved = !exists;
      return {
        savedOpportunities: nextSaved
          ? [...prev.savedOpportunities, id]
          : prev.savedOpportunities.filter((oid) => oid !== id),
      };
    });
    return nextSaved;
  }
}

/** Fetch all opportunities bookmarked by the current authenticated student. */
export async function getSavedOpportunities(page = 1): Promise<PaginatedResponse<BackendOpportunityItem>> {
  return await api.get<PaginatedResponse<BackendOpportunityItem>>(`/opportunities/saved/?page=${page}`);
}

/** Submit an application to an opportunity using active resume or custom file. */
export async function applyToOpportunity(
  opportunityId: string,
  payload: ApplyOpportunityPayload | string | null = {},
): Promise<BackendApplicationItem> {
  const isLegacy = typeof payload === "string" || payload === null;
  const actualPayload: ApplyOpportunityPayload = isLegacy
    ? { use_profile_resume: true, notes: payload ?? undefined }
    : (payload ?? {});

  const formData = new FormData();
  formData.append("use_profile_resume", String(actualPayload.use_profile_resume ?? true));
  if (actualPayload.notes) formData.append("notes", actualPayload.notes);
  if (actualPayload.resume) formData.append("resume", actualPayload.resume);

  try {
    const res = await api.post<{
      success: boolean;
      message: string;
      application: BackendApplicationItem;
    }>(`/opportunities/${opportunityId}/apply/`, formData);

    // Sync to local client state
    const app = res.application;
    const record: ApplicationRecord = {
      id: app.id,
      opportunityId: app.opportunity.id,
      resumeName: app.resume_name || "Active Resume",
      appliedAt: app.applied_at.slice(0, 10),
      status: app.status,
    };
    setState((prev) => ({
      applications: [record, ...prev.applications.filter((a) => a.opportunityId !== opportunityId)],
    }));

    return app;
  } catch (err: any) {
    if (err?.status && err.status >= 400 && err.status < 500) {
      throw err;
    }
    // Network error fallback for mock/demo
    const record: ApplicationRecord = {
      id: `app-local-${Date.now()}`,
      opportunityId,
      resumeName: actualPayload.resume?.name || getState().resume?.fileName || "Profile Resume",
      appliedAt: new Date().toISOString().slice(0, 10),
      status: "applied",
    };
    setState((prev) => ({
      applications: [record, ...prev.applications.filter((a) => a.opportunityId !== opportunityId)],
    }));
    return {
      id: record.id,
      opportunity: {
        id: opportunityId,
        title: "Opportunity",
        company: "Company",
        type: "internship",
        work_mode: "hybrid",
        location: "Campus",
        skills: [],
        stipend_min: null,
        stipend_max: null,
        salary_min: null,
        salary_max: null,
        prize_pool: "",
        duration_months: null,
        deadline: new Date().toISOString(),
        posted_at: new Date().toISOString(),
        is_employer_verified: true,
        status: "active",
        is_saved: false,
        has_applied: true,
      },
      resume_url: null,
      resume_name: record.resumeName,
      status: "applied",
      applied_at: new Date().toISOString(),
      notes: actualPayload.notes || "",
    };
  }
}

/** Fetch list of applications submitted by the current authenticated student. */
export async function getMyApplications(
  statusFilter?: string,
  search?: string,
  page = 1,
): Promise<PaginatedResponse<BackendApplicationItem>> {
  const params = new URLSearchParams();
  if (statusFilter && statusFilter !== "all") params.append("status", statusFilter);
  if (search) params.append("search", search);
  if (page) params.append("page", String(page));

  const qs = params.toString() ? `?${params.toString()}` : "";
  return await api.get<PaginatedResponse<BackendApplicationItem>>(`/applications/${qs}`);
}

/** Withdraw/delete a submitted application. */
export async function withdrawApplication(applicationId: string): Promise<void> {
  try {
    await api.delete(`/applications/${applicationId}/`);
  } catch (err: any) {
    if (err?.status && err.status >= 400 && err.status < 500) {
      throw err;
    }
  } finally {
    setState((prev) => ({
      applications: prev.applications.filter((a) => a.id !== applicationId),
    }));
  }
}

// ==========================================
// Backward-Compatibility Helpers for UI Sync
// ==========================================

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

export function hasApplied(opportunityId: string): boolean {
  return getState().applications.some((a) => a.opportunityId === opportunityId);
}

export function applicationsFor(status: ApplicationStatus | "all"): ApplicationRecord[] {
  const apps = getState().applications;
  if (status === "all") return apps;
  return apps.filter((a) => a.status === status);
}

export function loadSampleApplications() {
  const existing = getState().applications;
  if (existing.length > 0) return;
  const seeded: ApplicationRecord[] = SAMPLE_APPLICATIONS.map((s, i) => ({
    id: `a-seed-${i}`,
    opportunityId: s.opportunityId,
    resumeName: s.resumeName,
    appliedAt: s.appliedAt,
    status: s.status as ApplicationStatus,
  }));
  setState({ applications: [...seeded, ...existing] });
}
