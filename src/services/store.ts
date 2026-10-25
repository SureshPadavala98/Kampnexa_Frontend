import type { ApplicationStatus, Conversation, Listing, NotificationItem } from "@/data/types";
import { SEED_CONVERSATIONS, SEED_NOTIFICATIONS } from "@/data/demo";

/**
 * Local demo store for Kampnexa. This is a frontend prototype: state lives in
 * memory and mirrors to localStorage so a refresh keeps your demo data. No
 * passwords, tokens or file contents are ever stored here.
 */

export type VerificationStatus = "pending" | "verified" | "rejected";

export interface DemoUser {
  name: string;
  email: string;
  phone?: string;
  method: "google" | "email" | "phone";
}

export interface StudentProfile {
  fullName: string;
  course: string;
  year: string;
  graduationYear: string;
  skills: string[];
  contactEmail: string;
  contactPhone: string;
  showEmail: boolean;
  showPhone: boolean;
}

export interface ResumeRecord {
  fileName: string;
  sizeKb: number;
  uploadedAt: string;
}

export interface ApplicationRecord {
  id: string;
  opportunityId: string;
  resumeName: string;
  appliedAt: string;
  status: ApplicationStatus;
}

export interface KampnexaState {
  user: DemoUser | null;
  collegeId: string | null;
  verification: VerificationStatus | null;
  profile: StudentProfile | null;
  savedListings: string[];
  savedOpportunities: string[];
  applications: ApplicationRecord[];
  myListings: Listing[];
  resume: ResumeRecord | null;
  notifications: NotificationItem[];
  messages: Conversation[];
  reportedListings: string[];
}

export const STORAGE_KEY = "kampnexa:demo-state";

const emptyState: KampnexaState = {
  user: null,
  collegeId: null,
  verification: null,
  profile: null,
  savedListings: ["l-hcverma", "l-hero-cycle"],
  savedOpportunities: ["o-webcrafter", "o-codestorm"],
  applications: [],
  myListings: [],
  resume: null,
  notifications: SEED_NOTIFICATIONS,
  messages: SEED_CONVERSATIONS,
  reportedListings: [],
};

export const initialState: KampnexaState = emptyState;

let state: KampnexaState = emptyState;
const listeners = new Set<() => void>();

function loadFromStorage(): KampnexaState {
  if (typeof window === "undefined") return emptyState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    return { ...emptyState, ...(JSON.parse(raw) as KampnexaState) };
  } catch {
    return emptyState;
  }
}

// Hydrate lazily on first browser read so SSR renders the signed-out state.
let hydrated = false;

function ensureHydrated() {
  if (hydrated) return;
  hydrated = true;
  state = loadFromStorage();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getState(): KampnexaState {
  ensureHydrated();
  return state;
}

export function getServerState(): KampnexaState {
  return emptyState;
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked — demo keeps working in memory
  }
}

export function setState(patch: Partial<KampnexaState> | ((prev: KampnexaState) => Partial<KampnexaState>)) {
  ensureHydrated();
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  persist();
  listeners.forEach((l) => l());
}

export function resetDemoState() {
  state = emptyState;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  listeners.forEach((l) => l());
}
