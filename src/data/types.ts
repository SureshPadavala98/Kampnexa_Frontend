/** Shared TypeScript types used by pages and services. */

export type ListingCategory =
  "books" | "electronics" | "fashion" | "hostel" | "sports" | "cycles" | "lab" | "other";

export const LISTING_CATEGORIES: { value: ListingCategory; label: string }[] = [
  { value: "books", label: "Books" },
  { value: "electronics", label: "Electronics" },
  { value: "fashion", label: "Fashion" },
  { value: "hostel", label: "Hostel essentials" },
  { value: "sports", label: "Sports" },
  { value: "cycles", label: "Cycles" },
  { value: "lab", label: "Lab equipment" },
  { value: "other", label: "Other" },
];

export function categoryLabel(value: ListingCategory): string {
  return LISTING_CATEGORIES.find((c) => c.value === value)?.label ?? "Other";
}

export type ProductCondition = "new" | "like-new" | "good" | "fair";

export const CONDITIONS: { value: ProductCondition; label: string }[] = [
  { value: "new", label: "Brand new" },
  { value: "like-new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
];

export function conditionLabel(value: ProductCondition): string {
  return CONDITIONS.find((c) => c.value === value)?.label ?? value;
}

export type ContactPreference = "in-app" | "phone" | "email";

export type ListingStatus = "active" | "reserved" | "sold" | "removed" | "expired";

export interface Listing {
  id: string;
  title: string;
  category: ListingCategory;
  categoryId?: string;
  categoryName: string;
  price: number;
  condition: ProductCondition;
  description: string;
  collegeId: string;
  collegeName: string;
  collegeShortName: string;
  city: string;
  state: string;
  postedAt: string; // ISO date
  sellerName: string; // already masked by the backend ("Rahul S.")
  contactPreference: ContactPreference;
  /** Phone or email, only when the seller made it public and the viewer is a signed-in student. */
  contactValue: string | null;
  negotiable: boolean;
  images?: string[];
  status: ListingStatus;
  isSaved: boolean;
  isOwner: boolean;
  viewsCount?: number;
}

export type OpportunityType =
  "internship" | "job" | "part-time" | "hackathon" | "scholarship" | "ambassador";

export const OPPORTUNITY_TYPES: { value: OpportunityType; label: string }[] = [
  { value: "internship", label: "Internship" },
  { value: "job", label: "Fresher job" },
  { value: "part-time", label: "Part-time" },
  { value: "hackathon", label: "Hackathon" },
  { value: "scholarship", label: "Scholarship" },
  { value: "ambassador", label: "Campus ambassador" },
];

export function opportunityTypeLabel(value: OpportunityType): string {
  return OPPORTUNITY_TYPES.find((t) => t.value === value)?.label ?? value;
}

export type WorkMode = "remote" | "onsite" | "hybrid";

export interface Opportunity {
  id: string;
  title: string;
  company: string;
  type: OpportunityType;
  workMode: WorkMode;
  location: string;
  description: string;
  responsibilities: string[];
  skills: string[];
  eligibility?: string;
  durationMonths?: number;
  stipendMin?: number; // INR per month
  stipendMax?: number;
  salaryMin?: number; // INR per annum
  salaryMax?: number;
  prizePool?: string;
  deadline: string; // ISO date
  postedAt: string;
  verifiedEmployer: boolean;
  applicationRequirements: string[];
  hasApplied: boolean;
  isSaved: boolean;
  status?: string;
  companyDescription?: string;
  companyWebsite?: string;
  isAcceptingApplications?: boolean;
  companyLogoUrl?: string;
  /** "external" postings are applied to on the company's site via externalApplyUrl. */
  applyMode?: "internal" | "external";
  externalApplyUrl?: string;
  /** How well the signed-in student's resume/skills fit (detail view only). */
  match?: { percentage: number; matched_skills: string[]; missing_skills: string[] };
}

export type ApplicationStatus = "applied" | "under-review" | "interview" | "offered" | "rejected";

export const APPLICATION_STATUSES: { value: ApplicationStatus; label: string }[] = [
  { value: "applied", label: "Applied" },
  { value: "under-review", label: "Under review" },
  { value: "interview", label: "Interview" },
  { value: "offered", label: "Offered" },
  { value: "rejected", label: "Rejected" },
];

export function statusLabel(value: ApplicationStatus): string {
  return APPLICATION_STATUSES.find((s) => s.value === value)?.label ?? value;
}

export interface College {
  id: string;
  name: string;
  city: string;
  state: string;
  short_name?: string;
}

export type NotificationType = "application" | "listing" | "verification" | "recommendation";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  /** In-app path to open when the notification is clicked, if any. */
  link?: string;
}

export interface ChatMessage {
  id: string;
  from: "me" | "them";
  text: string;
  at: string; // ISO timestamp
}
