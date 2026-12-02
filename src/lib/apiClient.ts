import type { ApiErrorResponse } from "@/types/auth";

const rawBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").trim();
const BASE_URL = rawBase.replace(/\/+$/, "");

export const ACCESS_TOKEN_KEY = "kampnexa_access_token";
export const REFRESH_TOKEN_KEY = "kampnexa_refresh_token";

/** Fired on window when the session can no longer be refreshed (user must log in again). */
export const SESSION_EXPIRED_EVENT = "kampnexa:session-expired";

export class ApiError extends Error {
  status: number;
  data: ApiErrorResponse;
  errors?: Record<string, string[] | string>;

  constructor(status: number, message: string, data: ApiErrorResponse) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.errors = data.errors;
  }
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(tokens: { access: string; refresh?: string }) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
  if (tokens.refresh) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
  }
}

export function clearTokens() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return !!getAccessToken();
}

/** Turn any thrown value into a message that can be shown to the user. */
export function errorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (err instanceof ApiError) return err.message || fallback;
  if (err instanceof TypeError)
    return "Can't reach the server. Check your internet connection and try again.";
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/** First error message per field, for showing next to form inputs. */
export function fieldErrors(err: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (err instanceof ApiError && err.errors) {
    for (const [key, val] of Object.entries(err.errors)) {
      out[key] = Array.isArray(val) ? val.join(" ") : String(val);
    }
  }
  return out;
}

// A single in-flight refresh shared by every request that hits a 401.
let refreshPromise: Promise<string | null> | null = null;

async function doRefresh(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await fetch(`${BASE_URL}/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data: { access: string; refresh?: string } = await res.json();
    // The backend rotates refresh tokens and blacklists the old one, so the new
    // refresh token MUST be stored or the next refresh will fail.
    setTokens({ access: data.access, refresh: data.refresh });
    return data.access;
  } catch {
    return null;
  }
}

function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function expireSession() {
  clearTokens();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  }
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

function extractMessage(data: ApiErrorResponse, status: number): string {
  if (data.message) return data.message;
  if (typeof data.detail === "string") return data.detail;
  if (data.errors) {
    const flat = Object.values(data.errors).flat();
    if (flat.length) return flat.join(" ");
  }
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "Not found.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status >= 500) return "The server had a problem. Please try again shortly.";
  return "An unexpected error occurred.";
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return {} as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorData = data as ApiErrorResponse;
    throw new ApiError(response.status, extractMessage(errorData, response.status), errorData);
  }
  return data as T;
}

export async function apiClient<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const { skipAuth, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers || {});

  if (
    !(fetchOptions.body instanceof FormData) &&
    fetchOptions.body != null &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const token = skipAuth ? null : getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(url, { ...fetchOptions, headers });

  if (response.status === 401 && token && !endpoint.includes("/auth/token/refresh")) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      expireSession();
      return parseResponse<T>(response);
    }
    headers.set("Authorization", `Bearer ${newToken}`);
    const retry = await fetch(url, { ...fetchOptions, headers });
    if (retry.status === 401) expireSession();
    return parseResponse<T>(retry);
  }

  return parseResponse<T>(response);
}

function encodeBody(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  return body instanceof FormData ? body : JSON.stringify(body);
}

export const api = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "GET" }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "POST", body: encodeBody(body) }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "PUT", body: encodeBody(body) }),

  patch: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "PATCH", body: encodeBody(body) }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "DELETE" }),
};
