import type { ApplicationStatus, Conversation, Listing, NotificationItem } from "@/data/types";
import type { College } from "@/types/student";
import { SEED_CONVERSATIONS, SEED_NOTIFICATIONS } from "@/data/demo";

/**
 * Local demo store for Kampnexa. This is a frontend prototype: state lives in
 * memory and mirrors to localStorage so a refresh keeps your demo data. No
 * passwords, tokens or file contents are ever stored here.
 */

export type VerificationStatus = "pending" | "verified" | "rejected" | "unverified";

export interface DemoUser {
  id?: string;
  username?: string;
  name: string;
  email: string;
  phone?: string;
  role?: "STUDENT" | "EMPLOYER" | "ADMIN";
  method?: "google" | "email" | "phone";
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
  college: College | null;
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
  college: null,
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

export function setState(
  patch: Partial<KampnexaState> | ((prev: KampnexaState) => Partial<KampnexaState>),
) {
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

export const clearAllDemoData = resetDemoState;

export function sendMessage(conversationId: string, text: string) {
  if (!text.trim()) return;
  const now = new Date();
  const timeStr = `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
  setState((prev) => ({
    messages: prev.messages.map((c) =>
      c.id === conversationId
        ? {
            ...c,
            messages: [...c.messages, { from: "me", text: text.trim(), at: timeStr }],
          }
        : c,
    ),
  }));
}

export function getOrCreateConversation(withName: string, aboutListingId?: string): string {
  const current = getState().messages;
  const existing = current.find(
    (c) =>
      c.withName.toLowerCase() === withName.toLowerCase() ||
      (aboutListingId && c.aboutListingId === aboutListingId),
  );
  if (existing) return existing.id;
  const newId = `c-${Date.now()}`;
  const now = new Date();
  const timeStr = `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
  const newConv: Conversation = {
    id: newId,
    withName,
    aboutListingId,
    messages: [
      {
        from: "them",
        text: `Hi! Thanks for checking out my listing. Let me know if you want to meet on campus!`,
        at: timeStr,
      },
    ],
  };
  setState((prev) => ({ messages: [newConv, ...prev.messages] }));
  return newId;
}

export function markNotificationAsRead(id: string) {
  setState((prev) => ({
    notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  }));
}

export function markAllNotificationsAsRead() {
  setState((prev) => ({
    notifications: prev.notifications.map((n) => ({ ...n, read: true })),
  }));
}

export function deleteNotification(id: string) {
  setState((prev) => ({
    notifications: prev.notifications.filter((n) => n.id !== id),
  }));
}
