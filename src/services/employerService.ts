import { api } from "@/lib/apiClient";
import type { ApplicationStatus, OpportunityType, WorkMode } from "@/data/types";
import type { PaginatedResponse } from "@/types/marketplace";
import type { BackendOpportunityDetail } from "@/types/opportunity";
import { setState, getState } from "./store";

export type OpportunityStatus = "draft" | "active" | "closed" | "expired";

export interface EmployerProfile {
  id: string;
  name: string;
  email: string;
  phone_number: string | null;
  company_name: string;
  company_description: string;
  website: string;
  industry: string;
  location: string;
  company_size: string;
  logo_url: string | null;
  is_verified: boolean;
  verification_status: "pending" | "verified" | "rejected";
  created_at: string;
}

export interface EmployerOpportunity extends BackendOpportunityDetail {
  applications_count: number;
  new_applications_count: number;
}

export interface Applicant {
  student_id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  college: { id: string; name: string; short_name: string; city: string; state: string } | null;
  is_college_verified: boolean;
  course: string;
  academic_year: string;
  graduation_year: number | null;
  skills: string[];
}

export interface EmployerApplication {
  id: string;
  opportunity: { id: string; title: string; type: OpportunityType; status: string };
  applicant: Applicant;
  resume_url: string | null;
  resume_name: string;
  status: ApplicationStatus;
  status_updated_at: string | null;
  notes: string;
  employer_notes: string;
  applied_at: string;
  updated_at: string;
}

export interface EmployerDashboard {
  company: EmployerProfile;
  opportunities: { total: number; active: number; draft: number; closed: number };
  applications: Record<ApplicationStatus | "all", number>;
  recent_applications: EmployerApplication[];
}

export interface OpportunityInput {
  title: string;
  type: OpportunityType;
  work_mode: WorkMode;
  location: string;
  description: string;
  responsibilities: string[];
  skills: string[];
  eligibility: string;
  duration_months: number | null;
  stipend_min: number | null;
  stipend_max: number | null;
  salary_min: number | null;
  salary_max: number | null;
  prize_pool: string;
  deadline: string | null;
  application_requirements: string[];
  apply_mode: "internal" | "external";
  external_apply_url: string;
  status: Exclude<OpportunityStatus, "expired">;
}

export async function getEmployerProfile(): Promise<EmployerProfile> {
  const res = await api.get<{ success: boolean; profile: EmployerProfile }>("/employer/profile/");
  syncCompanyName(res.profile.company_name);
  return res.profile;
}

export async function updateEmployerProfile(
  payload: Partial<EmployerProfile>,
): Promise<EmployerProfile> {
  const res = await api.patch<{ success: boolean; profile: EmployerProfile }>(
    "/employer/profile/",
    payload,
  );
  syncCompanyName(res.profile.company_name, res.profile.name);
  return res.profile;
}

/** Upload a new company logo (PNG/JPG/WebP, up to 2 MB) or remove the current one. */
export async function updateEmployerLogo(logo: File | null): Promise<EmployerProfile> {
  const formData = new FormData();
  if (logo) formData.append("logo", logo);
  else formData.append("remove_logo", "true");
  const res = await api.patch<{ success: boolean; profile: EmployerProfile }>(
    "/employer/profile/",
    formData,
  );
  return res.profile;
}

function syncCompanyName(companyName: string, name?: string) {
  const user = getState().user;
  if (user) setState({ user: { ...user, companyName, ...(name ? { name } : {}) } });
}

export async function getEmployerDashboard(): Promise<EmployerDashboard> {
  const res = await api.get<{ success: boolean } & EmployerDashboard>("/employer/dashboard/");
  return res;
}

export async function getEmployerOpportunities(
  params: { status?: string; search?: string; page?: number } = {},
): Promise<PaginatedResponse<EmployerOpportunity>> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.search) qs.set("search", params.search);
  qs.set("page", String(params.page ?? 1));
  qs.set("page_size", "50");
  return api.get<PaginatedResponse<EmployerOpportunity>>(
    `/employer/opportunities/?${qs.toString()}`,
  );
}

export async function getEmployerOpportunity(id: string): Promise<EmployerOpportunity> {
  const res = await api.get<{ success: boolean; opportunity: EmployerOpportunity }>(
    `/employer/opportunities/${id}/`,
  );
  return res.opportunity;
}

export async function createEmployerOpportunity(
  payload: OpportunityInput,
): Promise<{ opportunity: EmployerOpportunity; message: string }> {
  return api.post("/employer/opportunities/", payload);
}

export async function updateEmployerOpportunity(
  id: string,
  payload: Partial<OpportunityInput>,
): Promise<EmployerOpportunity> {
  const res = await api.patch<{ success: boolean; opportunity: EmployerOpportunity }>(
    `/employer/opportunities/${id}/`,
    payload,
  );
  return res.opportunity;
}

export async function deleteEmployerOpportunity(
  id: string,
): Promise<{ closed: boolean; message: string }> {
  return api.delete(`/employer/opportunities/${id}/`);
}

export async function getEmployerApplications(
  params: { opportunity?: string; status?: string; search?: string; page?: number } = {},
): Promise<PaginatedResponse<EmployerApplication>> {
  const qs = new URLSearchParams();
  if (params.opportunity) qs.set("opportunity", params.opportunity);
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.search) qs.set("search", params.search);
  qs.set("page", String(params.page ?? 1));
  qs.set("page_size", "50");
  return api.get<PaginatedResponse<EmployerApplication>>(
    `/employer/applications/?${qs.toString()}`,
  );
}

export async function getEmployerApplication(id: string): Promise<EmployerApplication> {
  const res = await api.get<{ success: boolean; application: EmployerApplication }>(
    `/employer/applications/${id}/`,
  );
  return res.application;
}

export async function updateEmployerApplication(
  id: string,
  payload: { status?: ApplicationStatus; employer_notes?: string },
): Promise<EmployerApplication> {
  const res = await api.patch<{ success: boolean; application: EmployerApplication }>(
    `/employer/applications/${id}/`,
    payload,
  );
  return res.application;
}

export const COMPANY_SIZES = [
  { value: "1-10", label: "1-10 employees" },
  { value: "11-50", label: "11-50 employees" },
  { value: "51-200", label: "51-200 employees" },
  { value: "201-500", label: "201-500 employees" },
  { value: "501-1000", label: "501-1000 employees" },
  { value: "1000+", label: "1000+ employees" },
];
