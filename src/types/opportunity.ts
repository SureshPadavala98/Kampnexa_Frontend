import type { Opportunity, OpportunityType, WorkMode, ApplicationStatus } from "@/data/types";

export interface BackendOpportunityItem {
  id: string;
  title: string;
  company: string;
  type: OpportunityType;
  work_mode: WorkMode;
  location: string;
  skills: string[];
  stipend_min: number | null;
  stipend_max: number | null;
  salary_min: number | null;
  salary_max: number | null;
  prize_pool: string;
  duration_months: number | null;
  deadline: string | null;
  posted_at: string;
  is_employer_verified: boolean;
  status: string;
  is_saved: boolean;
  has_applied: boolean;
  company_logo_url?: string | null;
  apply_mode?: ApplyMode;
}

export type ApplyMode = "internal" | "external";

export interface OpportunityMatch {
  percentage: number;
  matched_skills: string[];
  missing_skills: string[];
}

export interface ResumeMatchItem {
  opportunity: BackendOpportunityItem;
  match_percentage: number;
  matched_skills: string[];
  missing_skills: string[];
}

export interface ResumeMatchesResponse {
  success: boolean;
  has_resume: boolean;
  resume_readable: boolean;
  detected_skills: string[];
  results: ResumeMatchItem[];
}

export interface BackendOpportunityDetail extends BackendOpportunityItem {
  external_apply_url?: string;
  match?: OpportunityMatch | null;
  description: string;
  responsibilities: string[];
  eligibility: string;
  application_requirements: string[];
  company_description?: string;
  company_website?: string;
  is_accepting_applications?: boolean;
  created_at: string;
  updated_at: string;
}

export interface BackendApplicationItem {
  id: string;
  opportunity: BackendOpportunityItem;
  resume_url: string | null;
  resume_name: string | null;
  status: ApplicationStatus;
  status_updated_at?: string | null;
  applied_at: string;
  notes: string;
}

export interface ApplyOpportunityPayload {
  use_profile_resume?: boolean;
  resume?: File | null;
  notes?: string;
}

export interface OpportunityFilters {
  search?: string;
  type?: string;
  work_mode?: string;
  location?: string;
  skills?: string;
  verified_only?: boolean;
  sort?: "newest" | "newest-deadline";
  page?: number;
  page_size?: number;
}

/** Convert a backend opportunity representation to the frontend Opportunity interface. */
export function backendOpportunityToFrontend(
  b: BackendOpportunityItem | BackendOpportunityDetail,
): Opportunity {
  const detail = "description" in b ? (b as BackendOpportunityDetail) : null;

  return {
    id: b.id,
    title: b.title,
    company: b.company,
    type: b.type,
    workMode: b.work_mode,
    location: b.location,
    stipendMin: b.stipend_min ?? undefined,
    stipendMax: b.stipend_max ?? undefined,
    salaryMin: b.salary_min ?? undefined,
    salaryMax: b.salary_max ?? undefined,
    prizePool: b.prize_pool || undefined,
    durationMonths: b.duration_months ?? undefined,
    deadline: b.deadline ? b.deadline.slice(0, 10) : "",
    postedAt: b.posted_at ? b.posted_at.slice(0, 10) : "",
    skills: Array.isArray(b.skills) ? b.skills : [],
    description: detail?.description ?? "",
    responsibilities: Array.isArray(detail?.responsibilities) ? detail.responsibilities : [],
    eligibility: detail?.eligibility ?? "",
    verifiedEmployer: Boolean(b.is_employer_verified),
    applicationRequirements:
      detail &&
      Array.isArray(detail.application_requirements) &&
      detail.application_requirements.length
        ? detail.application_requirements
        : ["Resume"],
    hasApplied: Boolean(b.has_applied),
    isSaved: Boolean(b.is_saved),
    status: b.status,
    companyDescription: detail?.company_description || undefined,
    companyWebsite: detail?.company_website || undefined,
    isAcceptingApplications: detail?.is_accepting_applications,
    companyLogoUrl: b.company_logo_url || undefined,
    applyMode: b.apply_mode ?? "internal",
    externalApplyUrl: detail?.external_apply_url || undefined,
    match: detail?.match ?? undefined,
  };
}
