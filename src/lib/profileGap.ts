import { ApiError } from "@/lib/apiClient";

export interface ProfileGap {
  percentage: number;
  missing: string[];
}

/** The missing profile items from a "profile_incomplete" API error, or null for other errors. */
export function profileGapFromError(err: unknown): ProfileGap | null {
  if (err instanceof ApiError && err.data?.code === "profile_incomplete") {
    return {
      percentage: err.data.profile_completion_percentage ?? 0,
      missing: err.data.missing_fields ?? [],
    };
  }
  return null;
}
