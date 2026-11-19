import { api } from "@/lib/apiClient";
import type { College } from "@/types/student";

export interface CollegeFilters {
  search?: string;
  state?: string;
  city?: string;
  verified_only?: boolean;
}

export async function getColleges(filters: CollegeFilters = {}): Promise<College[]> {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.state) params.set("state", filters.state);
  if (filters.city) params.set("city", filters.city);
  if (filters.verified_only) params.set("verified_only", "true");

  const query = params.toString() ? `?${params.toString()}` : "";
  const res = await api.get<{ success: boolean; results: College[] }>(`/student/colleges/${query}`);
  return res.results || [];
}

export async function getCollegeById(id: string): Promise<College | null> {
  try {
    const res = await api.get<{ success: boolean; college: College }>(`/student/colleges/${id}/`);
    return res.college || null;
  } catch {
    return null;
  }
}

export function extractStates(colleges: College[]): string[] {
  return [...new Set(colleges.map((c) => c.state).filter(Boolean))].sort();
}

export function extractCitiesForState(colleges: College[], state: string): string[] {
  return [...new Set(colleges.filter((c) => c.state === state).map((c) => c.city).filter(Boolean))].sort();
}
