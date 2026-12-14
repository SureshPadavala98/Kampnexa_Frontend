import { api } from "@/lib/apiClient";
import type { Listing, ListingStatus, ProductCondition } from "@/data/types";
import {
  type BackendCategory,
  type BackendProductDetail,
  type BackendProductListItem,
  type PaginatedResponse,
  type ProductCreatePayload,
  backendProductToListing,
  toBackendCondition,
} from "@/types/marketplace";
import { setSavedListing } from "./store";

export { backendProductToListing };

export interface ListingPage {
  items: Listing[];
  total: number;
  hasMore: boolean;
}

function toPage(res: PaginatedResponse<BackendProductListItem | BackendProductDetail>): ListingPage {
  return {
    items: res.results.map(backendProductToListing),
    total: res.count,
    hasMore: Boolean(res.next),
  };
}

/** Fetch all product categories. */
export async function getCategories(): Promise<BackendCategory[]> {
  const res = await api.get<{ success: boolean; categories: BackendCategory[] }>(
    "/marketplace/categories/",
  );
  return res.categories || [];
}

export interface ProductFilters {
  /** Backend category slug, or "all". */
  category?: string;
  conditions?: ProductCondition[];
  collegeId?: string;
  city?: string;
  state?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: "newest" | "price-asc" | "price-desc";
  excludeOwn?: boolean;
  page?: number;
  pageSize?: number;
}

/** Fetch a page of active listings matching the filters. */
export async function getProducts(filters: ProductFilters = {}): Promise<ListingPage> {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== "all") params.set("category", filters.category);
  if (filters.conditions?.length)
    params.set("condition", filters.conditions.map(toBackendCondition).join(","));
  if (filters.collegeId && filters.collegeId !== "all") params.set("college_id", filters.collegeId);
  if (filters.city && filters.city !== "all") params.set("city", filters.city);
  if (filters.state && filters.state !== "all") params.set("state", filters.state);
  if (filters.minPrice != null && !Number.isNaN(filters.minPrice))
    params.set("min_price", String(filters.minPrice));
  if (filters.maxPrice != null && !Number.isNaN(filters.maxPrice))
    params.set("max_price", String(filters.maxPrice));
  if (filters.search) params.set("search", filters.search);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.excludeOwn) params.set("exclude_own", "true");
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("page_size", String(filters.pageSize));

  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await api.get<PaginatedResponse<BackendProductListItem>>(
    `/marketplace/products/${qs}`,
  );
  return toPage(res);
}

/** Fetch a single listing (counts a view for non-owners). */
export async function getProductById(id: string): Promise<Listing> {
  const res = await api.get<{ success: boolean; product: BackendProductDetail }>(
    `/marketplace/products/${id}/`,
  );
  return backendProductToListing(res.product);
}

/** Create a new listing (multipart, so an image can be attached). */
export async function createProduct(payload: ProductCreatePayload): Promise<Listing> {
  const formData = new FormData();
  formData.append("title", payload.title);
  formData.append("category_id", payload.category_id);
  formData.append("price", String(payload.price));
  formData.append("condition", payload.condition);
  formData.append("description", payload.description);
  formData.append("is_negotiable", String(payload.is_negotiable));
  formData.append("contact_preference", payload.contact_preference);
  formData.append("is_rules_accepted", String(payload.is_rules_accepted));
  if (payload.image) formData.append("image", payload.image);

  const res = await api.post<{ success: boolean; message: string; product: BackendProductDetail }>(
    "/marketplace/products/",
    formData,
  );
  return backendProductToListing(res.product);
}

/** Change a listing's status (owner only): active, reserved or sold. */
export async function updateProductStatus(
  id: string,
  status: Extract<ListingStatus, "active" | "reserved" | "sold">,
): Promise<Listing> {
  const res = await api.patch<{ success: boolean; product: BackendProductDetail }>(
    `/marketplace/products/${id}/`,
    { status },
  );
  return backendProductToListing(res.product);
}

/** Edit a listing (owner only). Only the fields given are changed; a new image replaces the old one. */
export async function updateProduct(
  id: string,
  payload: Partial<ProductCreatePayload>,
): Promise<Listing> {
  const formData = new FormData();
  if (payload.title !== undefined) formData.append("title", payload.title);
  if (payload.category_id !== undefined) formData.append("category_id", payload.category_id);
  if (payload.price !== undefined) formData.append("price", String(payload.price));
  if (payload.condition !== undefined) formData.append("condition", payload.condition);
  if (payload.description !== undefined) formData.append("description", payload.description);
  if (payload.is_negotiable !== undefined)
    formData.append("is_negotiable", String(payload.is_negotiable));
  if (payload.contact_preference !== undefined)
    formData.append("contact_preference", payload.contact_preference);
  if (payload.image) formData.append("image", payload.image);

  const res = await api.patch<{ success: boolean; message: string; product: BackendProductDetail }>(
    `/marketplace/products/${id}/`,
    formData,
  );
  return backendProductToListing(res.product);
}

/** Toggle save/bookmark on a listing. Returns the new saved state. */
export async function toggleSaveProduct(productId: string): Promise<boolean> {
  const res = await api.post<{ success: boolean; is_saved: boolean }>(
    `/marketplace/products/${productId}/save/`,
  );
  setSavedListing(productId, res.is_saved);
  return res.is_saved;
}

export async function getSavedProducts(page = 1): Promise<ListingPage> {
  return toPage(
    await api.get<PaginatedResponse<BackendProductListItem>>(
      `/marketplace/saved/?page=${page}&page_size=50`,
    ),
  );
}

export async function getMyProducts(page = 1): Promise<ListingPage> {
  return toPage(
    await api.get<PaginatedResponse<BackendProductDetail>>(
      `/marketplace/my/?page=${page}&page_size=50`,
    ),
  );
}

export async function deleteProduct(productId: string): Promise<void> {
  await api.delete(`/marketplace/products/${productId}/`);
  setSavedListing(productId, false);
}

export async function reportProduct(productId: string, reason: string): Promise<string> {
  const res = await api.post<{ success: boolean; message: string }>(
    `/marketplace/products/${productId}/report/`,
    { reason },
  );
  return res.message;
}

/** Open (or reuse) an in-app chat with the seller. Returns the conversation id. */
export async function contactSeller(productId: string, message?: string): Promise<string> {
  const res = await api.post<{ success: boolean; conversation_id: string }>(
    `/marketplace/products/${productId}/contact/`,
    { message: message ?? "" },
  );
  return res.conversation_id;
}
