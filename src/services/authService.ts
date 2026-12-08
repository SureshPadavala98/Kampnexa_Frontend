import { api, setTokens, clearTokens, getRefreshToken, getAccessToken } from "@/lib/apiClient";
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  SendOtpPayload,
  SendOtpResponse,
} from "@/types/auth";
import { getState, resetState, setState, type SessionUser, type UserRole } from "./store";

function toSessionUser(user: AuthUser): SessionUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name || user.username,
    email: user.email || "",
    phone: user.phone_number || undefined,
    role: user.role,
    companyName: user.company_name ?? null,
  };
}

/** Where a user should land after signing in. */
export function homePathFor(role?: UserRole | null): "/employer/dashboard" | "/student/dashboard" {
  return role === "EMPLOYER" ? "/employer/dashboard" : "/student/dashboard";
}

/** Email a 6-digit signup code. Validates Step 1 details when provided. */
export async function sendSignupOtp(payload: SendOtpPayload): Promise<SendOtpResponse> {
  return api.post<SendOtpResponse>(
    "/auth/signup/send-otp/",
    { ...payload, role: payload.role || "STUDENT" },
    { skipAuth: true },
  );
}

/** Check a signup code before the rest of the form is submitted. */
export async function verifySignupOtp(
  email: string,
  otp_code: string,
): Promise<{ success: boolean; message: string }> {
  return api.post<{ success: boolean; message: string }>(
    "/auth/signup/verify-otp/",
    { email, otp_code },
    { skipAuth: true },
  );
}

/** Authenticate with username, email or phone and password. */
export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/login/", payload, { skipAuth: true });
  resetState();
  setTokens(response.tokens);
  setState({ user: toSessionUser(response.user) });
  return response;
}

/** Register a new student or employer account. */
export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>(
    "/auth/register/",
    { ...payload, role: payload.role || "STUDENT" },
    { skipAuth: true },
  );
  resetState();
  setTokens(response.tokens);
  setState({ user: toSessionUser(response.user) });
  return response;
}

/** Invalidate the refresh token on the backend and clear all local session data. */
export async function logoutUser(): Promise<void> {
  const refresh = getRefreshToken();
  if (refresh && getAccessToken()) {
    try {
      await api.post("/auth/logout/", { refresh });
    } catch {
      // Token already invalid or network down: still sign out locally.
    }
  }
  clearTokens();
  resetState();
}

/** Fetch the signed-in user. Returns null (and clears the session) if the token is no longer valid. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!getAccessToken()) return null;
  try {
    const res = await api.get<{ success: boolean; user: AuthUser }>("/auth/me/");
    setState({ user: toSessionUser(res.user) });
    return res.user;
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (status === 401) {
      clearTokens();
      resetState();
    }
    return null;
  }
}

export function currentRole(): UserRole | undefined {
  return getState().user?.role;
}

export async function requestPasswordReset(
  email: string,
): Promise<{ success: boolean; message: string; dev_otp?: string }> {
  return api.post(
    "/auth/password/forgot/",
    { email: email.trim().toLowerCase() },
    { skipAuth: true },
  );
}

export async function resetPassword(payload: {
  email: string;
  otp: string;
  new_password: string;
  new_password_confirm: string;
}): Promise<{ success: boolean; message: string }> {
  return api.post(
    "/auth/password/reset/",
    { ...payload, email: payload.email.trim().toLowerCase(), otp: payload.otp.trim() },
    { skipAuth: true },
  );
}

export async function changePassword(payload: {
  current_password: string;
  new_password: string;
  new_password_confirm: string;
}): Promise<void> {
  const res = await api.post<{ success: boolean; tokens: { access: string; refresh: string } }>(
    "/auth/password/change/",
    payload,
  );
  // All old sessions were revoked; keep this one alive with the fresh tokens.
  if (res.tokens) setTokens(res.tokens);
}
