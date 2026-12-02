import { api } from "@/lib/apiClient";
import type { ApplicationStatus, Opportunity } from "@/data/types";
import {
  type ApplyOpportunityPayload,
  type BackendApplicationItem,
  type BackendOpportunityDetail,
  type BackendOpportunityItem,
  type OpportunityFilters,
  backendOpportunityToFrontend,
} from "@/types/opportunity";
import type { PaginatedResponse } from "@/types/marketplace";
import { setSavedOpportunity } from "./store";

export { backendOpportunityToFrontend };

export interface OpportunityPage {
  items: Opportunity[];
  total: number;
  hasMore: boolean;
}

/** Fetch a page of open opportunities. */
export async function getOpportunities(filters: OpportunityFilters = {}): Promise<OpportunityPage> {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (filters.work_mode) params.set("work_mode", filters.work_mode);
  if (filters.location) params.set("location", filters.location);
  if (filters.skills) params.set("skills", filters.skills);
  if (filters.verified_only) params.set("verified_only", "true");
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.page_size) params.set("page_size", String(filters.page_size));

  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await api.get<PaginatedResponse<BackendOpportunityItem>>(`/opportunities/${qs}`);
  return {
    items: res.results.map(backendOpportunityToFrontend),
    total: res.count,
    hasMore: Boolean(res.next),
  };
}

export async function getOpportunityById(id: string): Promise<Opportunity> {
  const res = await api.get<{ success: boolean; opportunity: BackendOpportunityDetail }>(
    `/opportunities/${id}/`,
  );
  return backendOpportunityToFrontend(res.opportunity);
}

/** Toggle bookmark. Returns the new saved state. */
export async function toggleSaveOpportunity(id: string): Promise<boolean> {
  const res = await api.post<{ success: boolean; is_saved: boolean }>(`/opportunities/${id}/save/`);
  setSavedOpportunity(id, res.is_saved);
  return res.is_saved;
}

export async function getSavedOpportunities(page = 1): Promise<Opportunity[]> {
  const res = await api.get<PaginatedResponse<BackendOpportunityItem>>(
    `/opportunities/saved/?page=${page}&page_size=50`,
  );
  return res.results.map(backendOpportunityToFrontend);
}

/** Apply using the profile resume or an uploaded file. */
export async function applyToOpportunity(
  opportunityId: string,
  payload: ApplyOpportunityPayload = {},
): Promise<BackendApplicationItem> {
  const formData = new FormData();
  formData.append("use_profile_resume", String(payload.use_profile_resume ?? !payload.resume));
  if (payload.notes) formData.append("notes", payload.notes);
  if (payload.resume) formData.append("resume", payload.resume);

  const res = await api.post<{
    success: boolean;
    message: string;
    application: BackendApplicationItem;
  }>(`/opportunities/${opportunityId}/apply/`, formData);
  return res.application;
}

export async function getMyApplications(
  statusFilter?: string,
  search?: string,
  page = 1,
): Promise<PaginatedResponse<BackendApplicationItem>> {
  const params = new URLSearchParams();
  if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
  if (search) params.set("search", search);
  params.set("page", String(page));
  params.set("page_size", "50");
  return api.get<PaginatedResponse<BackendApplicationItem>>(`/applications/?${params.toString()}`);
}

export async function getApplicationStats(): Promise<Record<ApplicationStatus | "all", number>> {
  const res = await api.get<{
    success: boolean;
    counts: Record<ApplicationStatus | "all", number>;
  }>("/applications/stats/");
  return res.counts;
}

export async function withdrawApplication(applicationId: string): Promise<void> {
  await api.delete(`/applications/${applicationId}/`);
}
