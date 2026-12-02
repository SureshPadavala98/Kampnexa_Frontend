import type { NotificationItem } from "@/data/types";
import type { College } from "@/types/student";

/**
 * Small client-side cache of session state shared across pages (who is signed in,
 * their college, unread counts). The backend is the source of truth; this store
 * only mirrors what the API returned so the layout can render instantly. It is
 * persisted to localStorage so a refresh does not flash an empty sidebar.
 */

export type VerificationStatus = "pending" | "verified" | "rejected" | "unverified";
export type UserRole = "STUDENT" | "EMPLOYER" | "ADMIN";

export interface SessionUser {
  id?: string;
  username?: string;
  name: string;
  email: string;
  phone?: string;
  role?: UserRole;
  companyName?: string | null;
}

/** @deprecated kept for older imports; use SessionUser. */
export type DemoUser = SessionUser;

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
  url?: string;
}

export interface KampnexaState {
  user: SessionUser | null;
  collegeId: string | null;
  college: College | null;
  verification: VerificationStatus | null;
  profile: StudentProfile | null;
  /** Ids of listings/opportunities the student saved (kept in sync with API responses). */
  savedListings: string[];
  savedOpportunities: string[];
  resume: ResumeRecord | null;
  notifications: NotificationItem[];
  unreadMessages: number;
}

export const STORAGE_KEY = "kampnexa:state:v2";
const LEGACY_STORAGE_KEY = "kampnexa:demo-state";

const emptyState: KampnexaState = {
  user: null,
  collegeId: null,
  college: null,
  verification: null,
  profile: null,
  savedListings: [],
  savedOpportunities: [],
  resume: null,
  notifications: [],
  unreadMessages: 0,
};

export const initialState: KampnexaState = emptyState;

let state: KampnexaState = emptyState;
const listeners = new Set<() => void>();

function loadFromStorage(): KampnexaState {
  if (typeof window === "undefined") return emptyState;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as Partial<KampnexaState>;
    const merged = { ...emptyState };
    for (const key of Object.keys(emptyState) as (keyof KampnexaState)[]) {
      if (key in parsed) (merged as Record<string, unknown>)[key] = parsed[key];
    }
    return merged;
  } catch {
    return emptyState;
  }
}

// Hydrate lazily on first browser read so SSR renders the signed-out state.
let hydrated = false;

function ensureHydrated() {
  if (hydrated || typeof window === "undefined") return;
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
    // storage full or blocked; the in-memory state keeps working
  }
}

export function setState(
  patch: Partial<KampnexaState> | ((prev: KampnexaState) => Partial<KampnexaState>),
) {
  ensureHydrated();
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  persist();
  listeners.forEach((l) => l());
}

/** Wipe all cached session data (on logout). */
export function resetState() {
  state = emptyState;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  listeners.forEach((l) => l());
}

export function setSavedListing(id: string, saved: boolean) {
  setState((prev) => ({
    savedListings: saved
      ? prev.savedListings.includes(id)
        ? prev.savedListings
        : [...prev.savedListings, id]
      : prev.savedListings.filter((x) => x !== id),
  }));
}

export function setSavedOpportunity(id: string, saved: boolean) {
  setState((prev) => ({
    savedOpportunities: saved
      ? prev.savedOpportunities.includes(id)
        ? prev.savedOpportunities
        : [...prev.savedOpportunities, id]
      : prev.savedOpportunities.filter((x) => x !== id),
  }));
}
