import {
  setState,
  resetDemoState,
  type DemoUser,
  type StudentProfile,
  type VerificationStatus,
} from "./store";

/**
 * Mock authentication service. Nothing here talks to a server: signing in
 * creates a local demo user, and no password or credential is ever stored.
 * A real backend must own authentication, sessions and verification.
 */

export function signInDemo(partial: {
  name: string;
  email: string;
  phone?: string;
  method: DemoUser["method"];
}): DemoUser {
  const user: DemoUser = {
    name: partial.name || partial.email.split("@")[0] || "Student",
    email: partial.email,
    phone: partial.phone,
    method: partial.method,
  };
  setState({ user });
  return user;
}

export function signOut() {
  setState({ user: null });
}

export function requestCollegeVerification(collegeId: string): VerificationStatus {
  setState({ collegeId, verification: "pending" });
  return "pending";
}

/**
 * Demo-only helper that simulates the verification provider's decision.
 * Clearly labelled as a simulation in the UI; real verification must happen
 * on a backend.
 */
export function simulateVerificationDecision(outcome: "verified" | "rejected"): VerificationStatus {
  setState({ verification: outcome });
  return outcome;
}

export function saveProfile(profile: StudentProfile) {
  setState({ profile });
}

export function updatePrivacy(showEmail: boolean, showPhone: boolean) {
  setState((prev) => (prev.profile ? { profile: { ...prev.profile, showEmail, showPhone } } : {}));
}

export function clearAllDemoData() {
  resetDemoState();
}
