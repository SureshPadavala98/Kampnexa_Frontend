import type { ApiErrorResponse, AuthTokens } from "@/types/auth";

const rawBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").trim();
const BASE_URL = rawBase.replace(/\/+$/, "");

export const ACCESS_TOKEN_KEY = "kampnexa_access_token";
export const REFRESH_TOKEN_KEY = "kampnexa_refresh_token";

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

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) {
    clearTokens();
    return null;
  }

  try {
    const res = await fetch(`${BASE_URL}/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });

    if (!res.ok) {
      clearTokens();
      return null;
    }

    const data: { access: string } = await res.json();
    setTokens({ access: data.access });
    return data.access;
  } catch {
    clearTokens();
    return null;
  }
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

export async function apiClient<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const headers = new Headers(options.headers || {});

  // Add JSON Content-Type if body is not FormData and not already set
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!options.skipAuth) {
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 Unauthorized for token refresh
  if (
    response.status === 401 &&
    !options.skipAuth &&
    !endpoint.includes("/auth/login") &&
    !endpoint.includes("/auth/token/refresh")
  ) {
    if (!isRefreshing) {
      isRefreshing = true;
      const newToken = await refreshAccessToken();
      isRefreshing = false;

      if (newToken) {
        onRefreshed(newToken);
        headers.set("Authorization", `Bearer ${newToken}`);
        const retryRes = await fetch(url, { ...options, headers });
        if (retryRes.ok) {
          if (retryRes.status === 204) return {} as T;
          return (await retryRes.json()) as T;
        }
      }
    } else {
      // Wait for ongoing refresh
      const retryPromise = new Promise<T>((resolve, reject) => {
        subscribeTokenRefresh(async (newToken: string) => {
          headers.set("Authorization", `Bearer ${newToken}`);
          try {
            const retryRes = await fetch(url, { ...options, headers });
            if (retryRes.ok) {
              if (retryRes.status === 204) return resolve({} as T);
              return resolve((await retryRes.json()) as T);
            }
            const errData = (await retryRes.json().catch(() => ({}))) as ApiErrorResponse;
            reject(new ApiError(retryRes.status, errData.message || "Request failed", errData));
          } catch (err) {
            reject(err);
          }
        });
      });
      return retryPromise;
    }
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;
    const message =
      errorData.message ||
      (typeof errorData.detail === "string" ? errorData.detail : null) ||
      (errorData.errors
        ? Object.values(errorData.errors)
            .flat()
            .join(" ")
        : "An unexpected error occurred.");
    throw new ApiError(response.status, message, errorData);
  }

  return data as T;
}

export const api = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "GET" }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    apiClient<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    apiClient<T>(endpoint, { ...options, method: "DELETE" }),
};
