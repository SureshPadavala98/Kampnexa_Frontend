export interface College {
  id: string;
  name: string;
  short_name?: string;
  city: string;
  state: string;
  country?: string;
  college_type?: string;
  is_verified?: boolean;
  verification_status?: "pending" | "verified" | "rejected";
  website?: string;
  email_domains?: string[];
}

export interface StateWithCities {
  name: string;
  cities: string[];
}

export interface Skill {
  id: string;
  name: string;
}

export interface StudentProfileData {
  id: string;
  username: string;
  email: string | null;
  full_name: string;
  profile_pic: string | null;
  college: College | null;
  college_verification_status: "pending" | "verified" | "rejected" | "unverified";
  is_college_verified: boolean;
  course: string;
  academic_year: string;
  graduation_year: number | null;
  skills: Skill[];
  contact_email: string | null;
  contact_phone: string | null;
  is_contact_email_public: boolean;
  is_contact_phone_public: boolean;
  resume_url: string | null;
  is_profile_completed: boolean;
  profile_completion_percentage: number;
  /** Labels of profile items still empty; selling and applying need this to be empty. */
  profile_missing_fields?: string[];
  created_at: string;
  updated_at: string;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  course?: string;
  academic_year?: string;
  graduation_year?: number | null;
  skill_ids?: string[];
  contact_email?: string;
  contact_phone?: string;
  is_contact_email_public?: boolean;
  is_contact_phone_public?: boolean;
}

export interface ResumeData {
  url: string;
  name: string;
  size: number;
}

export interface CollegeVerificationResponse {
  success: boolean;
  message: string;
  college: College;
  verification_status: "pending" | "verified" | "rejected";
}

export const ACADEMIC_YEARS = [
  { value: "1st_year", label: "1st year" },
  { value: "2nd_year", label: "2nd year" },
  { value: "3rd_year", label: "3rd year" },
  { value: "4th_year", label: "4th year" },
  { value: "5th_year", label: "5th year" },
  { value: "final_year", label: "Final year" },
  { value: "graduated", label: "Graduated" },
] as const;
