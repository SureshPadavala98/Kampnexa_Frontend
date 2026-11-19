import { LISTINGS } from "@/data/listings";
import { COLLEGES, collegeById } from "@/data/colleges";
import type { Listing, ListingCategory, ProductCondition } from "@/data/types";
import { getState, setState } from "./store";

/**
 * Mock marketplace service. Queries run against static mock data plus listings
 * created in this session. Swap these functions for API calls when a backend
 * is connected — the signatures are designed for that.
 */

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
        l.category.includes(q) ||
        collegeById(l.collegeId)?.name.toLowerCase().includes(q),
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

export interface NewListingInput {
  title: string;
  category: ListingCategory;
  price: number;
  condition: ProductCondition;
  description: string;
  collegeId: string;
  contactPreference: Listing["contactPreference"];
  negotiable: boolean;
  images?: string[];
}

/**
 * Adds the listing to the local demo store only. It is never sent to a server
 * in this prototype — say so in the success message, never claim a real save.
 */
export function createListing(input: NewListingInput): Listing {
  const state = getState();
  const college = collegeById(input.collegeId);
  const listing: Listing = {
    id: `l-local-${Date.now()}`,
    title: input.title,
    category: input.category,
    price: input.price,
    condition: input.condition,
    description: input.description,
    collegeId: input.collegeId,
    city: college?.city ?? "",
    state: college?.state ?? "",
    postedAt: new Date().toISOString().slice(0, 10),
    sellerName: state.profile?.fullName || state.user?.name || "You",
    contactPreference: input.contactPreference,
    contactValue: "in-app chat (simulated)",
    negotiable: input.negotiable,
    images: input.images && input.images.length > 0 ? input.images : undefined,
  };
  setState((prev) => ({ myListings: [listing, ...prev.myListings] }));
  return listing;
}

export function isListingSaved(id: string): boolean {
  return getState().savedListings.includes(id);
}

export function toggleSaveListing(id: string): boolean {
  const saved = getState().savedListings.includes(id);
  setState((prev) => ({
    savedListings: saved ? prev.savedListings.filter((x) => x !== id) : [...prev.savedListings, id],
  }));
  return !saved;
}

/** Simulated report — no moderation backend exists in the prototype. */
export function reportListing(id: string, reason: string) {
  setState((prev) => ({
    reportedListings: prev.reportedListings.includes(id)
      ? prev.reportedListings
      : [...prev.reportedListings, id],
  }));
  return reason;
}

export interface SellerContactResult {
  preference: Listing["contactPreference"];
  /** Always masked/simulated in the prototype. */
  detail: string;
}

export function getSimulatedSellerContact(listing: Listing): SellerContactResult {
  if (listing.contactPreference === "in-app") {
    return {
      preference: "in-app",
      detail: "Open an in-app chat (demo — messages stay on this device).",
    };
  }
  return { preference: listing.contactPreference, detail: listing.contactValue };
}

export function marketplaceCities(): string[] {
  return [...new Set(LISTINGS.map((l) => l.city))].sort();
}

export function marketplaceStates(): string[] {
  return [...new Set(LISTINGS.map((l) => l.state))].sort();
}

export function marketplaceCollegeIds(): string[] {
  const ids = new Set(LISTINGS.map((l) => l.collegeId));
  return COLLEGES.filter((c) => ids.has(c.id)).map((c) => c.id);
}
