import { api, setTokens, clearTokens, getRefreshToken, getAccessToken } from "@/lib/apiClient";
import type { AuthResponse, AuthUser, LoginPayload, RegisterPayload } from "@/types/auth";
import {
  setState,
  resetDemoState,
  type DemoUser,
  type StudentProfile,
  type VerificationStatus,
} from "./store";

function mapAuthUserToDemoUser(user: AuthUser): DemoUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name || user.username,
    email: user.email || "",
    phone: user.phone_number || undefined,
    role: user.role,
    method: "email",
  };
}

/** Authenticate with username/email and password against the Django backend. */
export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/login/", payload, { skipAuth: true });
  setTokens(response.tokens);
  setState({ user: mapAuthUserToDemoUser(response.user) });
  return response;
}

/** Register a new student account against the Django backend. */
export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>(
    "/auth/register/",
    { ...payload, role: payload.role || "STUDENT" },
    { skipAuth: true },
  );
  setTokens(response.tokens);
  setState({ user: mapAuthUserToDemoUser(response.user) });
  return response;
}

/** Invalidate refresh token on backend and clear local tokens. */
export async function logoutUser(): Promise<void> {
  const refresh = getRefreshToken();
  if (refresh) {
    try {
      await api.post("/auth/logout/", { refresh });
    } catch {
      // Ignore logout errors if token already invalidated or network down
    }
  }
  clearTokens();
  setState({ user: null });
}

/** Fetch current user details from backend using JWT access token. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!getAccessToken()) return null;
  try {
    const res = await api.get<{ success: boolean; user: AuthUser }>("/auth/me/");
    if (res.user) {
      setState({ user: mapAuthUserToDemoUser(res.user) });
      return res.user;
    }
    return null;
  } catch {
    clearTokens();
    setState({ user: null });
    return null;
  }
}

/** Legacy demo sign in helper (fallback). */
export function signInDemo(partial: {
  name: string;
  email: string;
  phone?: string;
  method?: DemoUser["method"];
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
  logoutUser();
}

export function requestCollegeVerification(collegeId: string): VerificationStatus {
  setState({ collegeId, verification: "pending" });
  return "pending";
}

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
  clearTokens();
  resetDemoState();
}
