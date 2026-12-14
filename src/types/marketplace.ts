import type {
  ContactPreference,
  Listing,
  ListingCategory,
  ListingStatus,
  ProductCondition,
} from "@/data/types";

export interface BackendCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface BackendProductBase {
  id: string;
  title: string;
  category_name: string;
  category_slug: string;
  price: string | number;
  condition: string;
  is_negotiable: boolean;
  college_id: string;
  college_name: string;
  college_short_name: string;
  college_city: string;
  college_state: string;
  seller_display_name: string;
  image_url: string | null;
  status: string;
  is_saved: boolean;
  is_owner: boolean;
  created_at: string;
}

export type BackendProductListItem = BackendProductBase;

export interface BackendProductDetail extends BackendProductBase {
  description: string;
  category: BackendCategory;
  contact_preference: "in_app" | "phone" | "email";
  seller_contact: string | null;
  views_count: number;
  is_rules_accepted: boolean;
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
    case "fair":
      return "fair";
    default:
      return "good";
  }
}

export function toBackendCondition(
  frontendCondition: ProductCondition,
): "brand_new" | "like_new" | "good" | "fair" {
  switch (frontendCondition) {
    case "new":
      return "brand_new";
    case "like-new":
      return "like_new";
    case "fair":
      return "fair";
    default:
      return "good";
  }
}

export function toFrontendContactPref(backendPref: string): ContactPreference {
  if (backendPref === "phone") return "phone";
  if (backendPref === "email") return "email";
  return "in-app";
}

export function toBackendContactPref(
  frontendPref: ContactPreference,
): "in_app" | "phone" | "email" {
  if (frontendPref === "phone") return "phone";
  if (frontendPref === "email") return "email";
  return "in_app";
}

/** Maps a backend category (slug or name) to the icon/colour group used by the UI. */
export function toListingCategory(slugOrName: string): ListingCategory {
  const norm = slugOrName.toLowerCase().replace(/[^a-z]/g, "");
  if (norm.includes("book")) return "books";
  if (norm.includes("elect")) return "electronics";
  if (norm.includes("fash") || norm.includes("cloth")) return "fashion";
  if (norm.includes("hostel")) return "hostel";
  if (norm.includes("sport")) return "sports";
  if (norm.includes("cycle") || norm.includes("bike")) return "cycles";
  if (norm.includes("lab")) return "lab";
  return "other";
}

/** Converts a backend product to the frontend Listing shape. */
export function backendProductToListing(p: BackendProductListItem | BackendProductDetail): Listing {
  const detail = "description" in p ? (p as BackendProductDetail) : null;
  return {
    id: p.id,
    title: p.title,
    category: toListingCategory(p.category_slug || p.category_name || "other"),
    categoryId: detail?.category?.id,
    categoryName: p.category_name || "Other",
    price: typeof p.price === "number" ? p.price : parseFloat(String(p.price)) || 0,
    condition: toFrontendCondition(p.condition),
    description: detail?.description ?? "",
    collegeId: p.college_id || "",
    collegeName: p.college_name || "",
    collegeShortName: p.college_short_name || "",
    city: p.college_city || "",
    state: p.college_state || "",
    postedAt: p.created_at,
    sellerName: p.seller_display_name || "Student",
    contactPreference: detail ? toFrontendContactPref(detail.contact_preference) : "in-app",
    contactValue: detail?.seller_contact ?? null,
    negotiable: Boolean(p.is_negotiable),
    images: p.image_url ? [p.image_url] : undefined,
    status: (p.status as ListingStatus) || "active",
    isSaved: Boolean(p.is_saved),
    isOwner: Boolean(p.is_owner),
    viewsCount: detail?.views_count,
  };
}
