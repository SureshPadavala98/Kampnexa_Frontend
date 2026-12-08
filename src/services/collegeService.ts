import { api } from "@/lib/apiClient";
import type { College, StateWithCities } from "@/types/student";

/** Indian states with their cities (directory plus cities of colleges on file). */
export async function getLocations(): Promise<StateWithCities[]> {
  const res = await api.get<{ success: boolean; states: StateWithCities[] }>("/student/locations/");
  return res.states || [];
}

/** Add a college that is missing from the list ("Other"). Returns the existing one if already added. */
export async function createCollege(input: {
  name: string;
  city: string;
  state: string;
}): Promise<College> {
  const res = await api.post<{ success: boolean; college: College }>("/student/colleges/", input);
  return res.college;
}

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
  return [
    ...new Set(
      colleges
        .filter((c) => c.state === state)
        .map((c) => c.city)
        .filter(Boolean),
    ),
  ].sort();
}
