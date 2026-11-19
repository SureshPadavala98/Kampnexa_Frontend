import type { College } from "./types";

/** Mock college directory spanning Andhra Pradesh, Telangana and other Indian states. */
export const COLLEGES: College[] = [
  { id: "iith", name: "IIT Hyderabad", city: "Sangareddy", state: "Telangana" },
  { id: "nitw", name: "NIT Warangal", city: "Warangal", state: "Telangana" },
  { id: "iiith", name: "IIIT Hyderabad", city: "Hyderabad", state: "Telangana" },
  {
    id: "cbit",
    name: "Chaitanya Bharathi Institute of Technology",
    city: "Hyderabad",
    state: "Telangana",
  },
  {
    id: "osmania",
    name: "Osmania University College of Engineering",
    city: "Hyderabad",
    state: "Telangana",
  },
  { id: "kakatiya", name: "Kakatiya University", city: "Warangal", state: "Telangana" },
  {
    id: "au",
    name: "Andhra University College of Engineering",
    city: "Visakhapatnam",
    state: "Andhra Pradesh",
  },
  { id: "jntuk", name: "JNTU Kakinada", city: "Kakinada", state: "Andhra Pradesh" },
  { id: "srmap", name: "SRM University AP", city: "Amaravati", state: "Andhra Pradesh" },
  { id: "vitap", name: "VIT-AP University", city: "Amaravati", state: "Andhra Pradesh" },
  { id: "rvce", name: "RV College of Engineering", city: "Bengaluru", state: "Karnataka" },
  { id: "coep", name: "COEP Technological University", city: "Pune", state: "Maharashtra" },
  { id: "dtu", name: "Delhi Technological University", city: "New Delhi", state: "Delhi" },
];

export function collegeById(id: string): College | undefined {
  return COLLEGES.find((c) => c.id === id);
}

export function statesOfIndia(): string[] {
  return [...new Set(COLLEGES.map((c) => c.state))].sort();
}

export function citiesForState(state: string): string[] {
  return [...new Set(COLLEGES.filter((c) => c.state === state).map((c) => c.city))].sort();
}

export function collegesForStateCity(state: string, city: string): College[] {
  return COLLEGES.filter((c) => c.state === state && c.city === city);
}

export function collegeShortName(name: string): string {
  if (name.length <= 28) return name;
  const upper = name.replace(/[^A-Z ]/g, "").trim();
  if (upper.length >= 3 && upper.length <= 8) return upper;
  return name
    .split(" ")
    .slice(0, 3)
    .map((w) => w[0])
    .join("");
}
