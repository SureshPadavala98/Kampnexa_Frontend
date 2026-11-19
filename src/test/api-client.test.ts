import { describe, expect, it, beforeEach } from "vitest";
import {
  setTokens,
  getAccessToken,
  getRefreshToken,
  clearTokens,
  isAuthenticated,
  ApiError,
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
} from "@/lib/apiClient";

describe("apiClient token management", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("stores and retrieves access and refresh tokens", () => {
    expect(isAuthenticated()).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();

    setTokens({ access: "test_access_token", refresh: "test_refresh_token" });

    expect(isAuthenticated()).toBe(true);
    expect(getAccessToken()).toBe("test_access_token");
    expect(getRefreshToken()).toBe("test_refresh_token");
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe("test_access_token");
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe("test_refresh_token");
  });

  it("updates access token independently if refresh token is omitted", () => {
    setTokens({ access: "initial_access", refresh: "initial_refresh" });
    setTokens({ access: "new_access" });

    expect(getAccessToken()).toBe("new_access");
    expect(getRefreshToken()).toBe("initial_refresh");
  });

  it("clears tokens correctly on logout", () => {
    setTokens({ access: "access", refresh: "refresh" });
    expect(isAuthenticated()).toBe(true);

    clearTokens();

    expect(isAuthenticated()).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it("formats ApiError properly with status and error details", () => {
    const errorData = {
      success: false,
      message: "Validation failed",
      errors: { username: ["A user with this username already exists."] },
    };
    const error = new ApiError(400, "Validation failed", errorData);

    expect(error.name).toBe("ApiError");
    expect(error.status).toBe(400);
    expect(error.message).toBe("Validation failed");
    expect(error.errors?.username).toEqual(["A user with this username already exists."]);
  });
});
