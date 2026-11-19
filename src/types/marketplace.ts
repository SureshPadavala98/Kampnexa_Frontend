import type { ContactPreference, ListingCategory, ProductCondition } from "@/data/types";

export interface BackendCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface BackendProductListItem {
  id: string;
  title: string;
  category_name: string;
  price: string | number;
  condition: string;
  is_negotiable: boolean;
  college_name: string;
  college_city: string;
  college_state: string;
  seller_display_name: string;
  image_url: string | null;
  status: string;
  created_at: string;
}

export interface BackendProductDetail {
  id: string;
  title: string;
  description: string;
  category: BackendCategory;
  price: string | number;
  condition: string;
  is_negotiable: boolean;
  contact_preference: "in_app" | "phone" | "email";
  college_name: string;
  college_city: string;
  college_state: string;
  seller_display_name: string;
  image_url: string | null;
  status: string;
  views_count: number;
  is_rules_accepted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductCreatePayload {
  title: string;
  category_id: string;
  price: number;
  condition: "brand_new" | "like_new" | "good" | "fair";
  description: string;
  is_negotiable: boolean;
  contact_preference: "in_app" | "phone" | "email";
  is_rules_accepted: boolean;
  image?: File | null;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function toFrontendCondition(backendCondition: string): ProductCondition {
  switch (backendCondition) {
    case "brand_new":
      return "new";
    case "like_new":
      return "like-new";
    case "good":
      return "good";
    case "fair":
      return "fair";
    default:
      return "good";
  }
}

export function toBackendCondition(frontendCondition: ProductCondition): "brand_new" | "like_new" | "good" | "fair" {
  switch (frontendCondition) {
    case "new":
      return "brand_new";
    case "like-new":
      return "like_new";
    case "good":
      return "good";
    case "fair":
      return "fair";
    default:
      return "good";
  }
}

export function toFrontendContactPref(backendPref: string): ContactPreference {
  switch (backendPref) {
    case "in_app":
      return "in-app";
    case "phone":
      return "phone";
    case "email":
      return "email";
    default:
      return "in-app";
  }
}

export function toBackendContactPref(frontendPref: ContactPreference): "in_app" | "phone" | "email" {
  switch (frontendPref) {
    case "in-app":
      return "in_app";
    case "phone":
      return "phone";
    case "email":
      return "email";
    default:
      return "in_app";
  }
}

export function toListingCategory(slugOrName: string): ListingCategory {
  const norm = slugOrName.toLowerCase().replace(/[^a-z]/g, "");
  if (norm.includes("book")) return "books";
  if (norm.includes("elect")) return "electronics";
  if (norm.includes("fash")) return "fashion";
  if (norm.includes("hostel")) return "hostel";
  if (norm.includes("sport")) return "sports";
  if (norm.includes("cycle") || norm.includes("bike")) return "cycles";
  if (norm.includes("lab")) return "lab";
  return "other";
}
