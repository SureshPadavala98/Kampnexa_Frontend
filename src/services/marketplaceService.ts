import { api } from "@/lib/apiClient";
import type { Listing, ListingCategory, ProductCondition, ContactPreference } from "@/data/types";
import {
  type BackendCategory,
  type BackendProductDetail,
  type BackendProductListItem,
  type PaginatedResponse,
  type ProductCreatePayload,
  toBackendCondition,
  toBackendContactPref,
  toFrontendCondition,
  toFrontendContactPref,
  toListingCategory,
} from "@/types/marketplace";
import { getState, setState } from "./store";
import { LISTINGS } from "@/data/listings";

/** Converts a backend product to the frontend Listing format. */
export function backendProductToListing(
  p: BackendProductListItem | BackendProductDetail,
): Listing {
  const isDetail = "description" in p;
  const detail = isDetail ? (p as BackendProductDetail) : null;

  const categoryName = p.category_name || (detail ? detail.category?.name : "");

  return {
    id: p.id,
    title: p.title,
    category: toListingCategory(categoryName || "other"),
    price: typeof p.price === "number" ? p.price : parseFloat(String(p.price)) || 0,
    condition: toFrontendCondition(p.condition),
    description: detail?.description || "",
    collegeId: "",
    city: p.college_city || "",
    state: p.college_state || "",
    postedAt: p.created_at || new Date().toISOString(),
    sellerName: p.seller_display_name || "Campus Student",
    contactPreference: detail
      ? toFrontendContactPref(detail.contact_preference)
      : "in-app",
    contactValue: detail
      ? detail.contact_preference === "in_app"
        ? "In-app Chat"
        : detail.contact_preference
      : "In-app Chat",
    negotiable: Boolean(p.is_negotiable),
    images: p.image_url ? [p.image_url] : undefined,
  };
}

/** Fetch all product categories from the backend. */
export async function getCategories(): Promise<BackendCategory[]> {
  const res = await api.get<{ success: boolean; categories: BackendCategory[] }>(
    "/marketplace/categories/",
    { skipAuth: true },
  );
  return res.categories || [];
}

export interface ProductFilters {
  category?: string;
  condition?: string;
  college_id?: string;
  min_price?: number;
  max_price?: number;
  search?: string;
  is_negotiable?: boolean;
  page?: number;
  page_size?: number;
}

/** Fetch paginated products matching the given filter criteria. */
export async function getProducts(
  filters: ProductFilters = {},
): Promise<PaginatedResponse<BackendProductListItem>> {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== "all") params.append("category", filters.category);
  if (filters.condition) params.append("condition", filters.condition);
  if (filters.college_id && filters.college_id !== "all") params.append("college_id", filters.college_id);
  if (filters.min_price != null && !Number.isNaN(filters.min_price))
    params.append("min_price", String(filters.min_price));
  if (filters.max_price != null && !Number.isNaN(filters.max_price))
    params.append("max_price", String(filters.max_price));
  if (filters.search) params.append("search", filters.search);
  if (filters.is_negotiable) params.append("is_negotiable", "true");
  if (filters.page) params.append("page", String(filters.page));
  if (filters.page_size) params.append("page_size", String(filters.page_size));

  const qs = params.toString() ? `?${params.toString()}` : "";
  return await api.get<PaginatedResponse<BackendProductListItem>>(
    `/marketplace/products/${qs}`,
    { skipAuth: true },
  );
}

/** Fetch single product detail by ID (increments views count on backend). */
export async function getProductById(id: string): Promise<BackendProductDetail> {
  const res = await api.get<{ success: boolean; product: BackendProductDetail }>(
    `/marketplace/products/${id}/`,
    { skipAuth: true },
  );
  return res.product;
}

/** Create a new marketplace product with multipart form upload. */
export async function createProduct(payload: ProductCreatePayload): Promise<BackendProductDetail> {
  const formData = new FormData();
  formData.append("title", payload.title);
  formData.append("category_id", payload.category_id);
  formData.append("price", String(payload.price));
  formData.append("condition", payload.condition);
  formData.append("description", payload.description);
  formData.append("is_negotiable", String(payload.is_negotiable));
  formData.append("contact_preference", payload.contact_preference);
  formData.append("is_rules_accepted", String(payload.is_rules_accepted));

  if (payload.image) {
    formData.append("image", payload.image);
  }

  const res = await api.post<{ success: boolean; message: string; product: BackendProductDetail }>(
    "/marketplace/products/",
    formData,
  );

  // Synchronize local store for immediate UI reaction
  const listing = backendProductToListing(res.product);
  setState((prev) => ({ myListings: [listing, ...prev.myListings] }));

  return res.product;
}

/** Update an existing marketplace product with multipart form upload. */
export async function updateProduct(
  productId: string,
  payload: Partial<ProductCreatePayload>,
): Promise<BackendProductDetail> {
  const formData = new FormData();
  if (payload.title !== undefined) formData.append("title", payload.title);
  if (payload.category_id !== undefined) formData.append("category_id", payload.category_id);
  if (payload.price !== undefined) formData.append("price", String(payload.price));
  if (payload.condition !== undefined) formData.append("condition", payload.condition);
  if (payload.description !== undefined) formData.append("description", payload.description);
  if (payload.is_negotiable !== undefined) formData.append("is_negotiable", String(payload.is_negotiable));
  if (payload.contact_preference !== undefined) formData.append("contact_preference", payload.contact_preference);
  if (payload.is_rules_accepted !== undefined) formData.append("is_rules_accepted", String(payload.is_rules_accepted));

  if (payload.image) {
    formData.append("image", payload.image);
  }

  const res = await api.put<{ success: boolean; message: string; product: BackendProductDetail }>(
    `/marketplace/products/${productId}/`,
    formData,
  );

  const updatedListing = backendProductToListing(res.product);
  setState((prev) => ({
    myListings: prev.myListings.map((l) => (l.id === productId ? updatedListing : l)),
  }));

  return res.product;
}

/** Toggle save/bookmark on a product on the backend. */
export async function toggleSaveProduct(productId: string): Promise<boolean> {
  const res = await api.post<{ success: boolean; is_saved: boolean; message: string }>(
    `/marketplace/products/${productId}/save/`,
  );

  // Synchronize reactive client store
  setState((prev) => {
    const exists = prev.savedListings.includes(productId);
    return {
      savedListings: res.is_saved
        ? exists
          ? prev.savedListings
          : [...prev.savedListings, productId]
        : prev.savedListings.filter((id) => id !== productId),
    };
  });

  return res.is_saved;
}

/** Get list of products saved by the current authenticated student. */
export async function getSavedProducts(page = 1): Promise<PaginatedResponse<BackendProductListItem>> {
  return await api.get<PaginatedResponse<BackendProductListItem>>(
    `/marketplace/saved/?page=${page}`,
  );
}

/** Get list of products created by the current authenticated student. */
export async function getMyProducts(page = 1): Promise<PaginatedResponse<BackendProductListItem>> {
  return await api.get<PaginatedResponse<BackendProductListItem>>(
    `/marketplace/my/?page=${page}`,
  );
}

/** Remove/delete a product created by the authenticated student. */
export async function deleteProduct(productId: string): Promise<void> {
  await api.delete(`/marketplace/products/${productId}/`);
  setState((prev) => ({
    myListings: prev.myListings.filter((l) => l.id !== productId),
    savedListings: prev.savedListings.filter((id) => id !== productId),
  }));
}

/** Report an inappropriate product listing. */
export async function reportProduct(productId: string, reason: string): Promise<void> {
  await api.post(`/marketplace/products/${productId}/report/`, { reason });
  setState((prev) => ({
    reportedListings: prev.reportedListings.includes(productId)
      ? prev.reportedListings
      : [...prev.reportedListings, productId],
  }));
}

// ==========================================
// Backward-Compatibility Helpers for UI Sync
// ==========================================

export function isListingSaved(id: string): boolean {
  return getState().savedListings.includes(id);
}

export function toggleSaveListing(id: string): boolean {
  // Dispatches optimistic client store update and network call
  toggleSaveProduct(id).catch(() => {
    // If network fails, local toggle keeps UI responsive
  });
  const saved = getState().savedListings.includes(id);
  setState((prev) => ({
    savedListings: saved ? prev.savedListings.filter((x) => x !== id) : [...prev.savedListings, id],
  }));
  return !saved;
}

export interface ListingQuery {
  search?: string;
  category?: ListingCategory | "all";
  collegeId?: string | "all";
  city?: string | "all";
  state?: string | "all";
  minPrice?: number;
  maxPrice?: number;
  conditions?: ProductCondition[];
  sort?: "newest" | "price-asc" | "price-desc";
  page?: number;
  pageSize?: number;
}

export interface ListingQueryResult {
  items: Listing[];
  total: number;
  hasMore: boolean;
}

export function allListings(): Listing[] {
  return [...getState().myListings, ...LISTINGS];
}

export function listingById(id: string): Listing | undefined {
  return allListings().find((l) => l.id === id);
}

export function queryListings(query: ListingQuery = {}): ListingQueryResult {
  const {
    search,
    category = "all",
    collegeId = "all",
    city = "all",
    state = "all",
    minPrice,
    maxPrice,
    conditions,
    sort = "newest",
    page = 1,
    pageSize = 9,
  } = query;

  let items = allListings();

  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.category.includes(q),
    );
  }
  if (category !== "all") items = items.filter((l) => l.category === category);
  if (collegeId !== "all") items = items.filter((l) => l.collegeId === collegeId);
  if (city !== "all") items = items.filter((l) => l.city === city);
  if (state !== "all") items = items.filter((l) => l.state === state);
  if (typeof minPrice === "number" && !Number.isNaN(minPrice))
    items = items.filter((l) => l.price >= minPrice);
  if (typeof maxPrice === "number" && !Number.isNaN(maxPrice))
    items = items.filter((l) => l.price <= maxPrice);
  if (conditions && conditions.length > 0)
    items = items.filter((l) => conditions.includes(l.condition));

  items = [...items].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
  });

  const total = items.length;
  const start = (page - 1) * pageSize;
  const paged = items.slice(start, start + pageSize);
  return { items: paged, total, hasMore: start + pageSize < total };
}

export function reportListing(id: string, reason: string) {
  reportProduct(id, reason).catch(() => {});
  return reason;
}

export interface SellerContactResult {
  preference: ContactPreference;
  detail: string;
}

export function getSimulatedSellerContact(listing: Listing): SellerContactResult {
  if (listing.contactPreference === "in-app") {
    return {
      preference: "in-app",
      detail: "Open in-app campus chat with seller.",
    };
  }
  return { preference: listing.contactPreference, detail: listing.contactValue || "Available on request" };
}

export function marketplaceCities(): string[] {
  return [...new Set(LISTINGS.map((l) => l.city))].filter(Boolean).sort();
}

export function marketplaceStates(): string[] {
  return [...new Set(LISTINGS.map((l) => l.state))].filter(Boolean).sort();
}
