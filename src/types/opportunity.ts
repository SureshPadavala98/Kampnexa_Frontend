import type {
  Opportunity,
  OpportunityType,
  WorkMode,
  ApplicationStatus,
} from "@/data/types";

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
  deadline: string;
  posted_at: string;
  is_employer_verified: boolean;
  status: string;
  is_saved: boolean;
  has_applied: boolean;
}

export interface BackendOpportunityDetail extends BackendOpportunityItem {
  description: string;
  responsibilities: string[];
  eligibility: string;
  application_requirements: string[];
  created_at: string;
  updated_at: string;
}

export interface BackendApplicationItem {
  id: string;
  opportunity: BackendOpportunityItem | BackendOpportunityDetail;
  resume_url: string | null;
  resume_name: string | null;
  status: ApplicationStatus;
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
  const isDetail = "description" in b;
  const detail = isDetail ? (b as BackendOpportunityDetail) : null;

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
    deadline: b.deadline ? b.deadline.slice(0, 10) : new Date().toISOString().slice(0, 10),
    postedAt: b.posted_at ? b.posted_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
    skills: Array.isArray(b.skills) ? b.skills : [],
    description: detail?.description || "",
    responsibilities: Array.isArray(detail?.responsibilities) ? detail.responsibilities : [],
    eligibility: detail?.eligibility || "",
    verifiedEmployer: Boolean(b.is_employer_verified),
    applicationRequirements: Array.isArray(detail?.application_requirements)
      ? detail.application_requirements
      : ["Resume"],
    hasApplied: Boolean(b.has_applied),
  };
}
