/** Indian-locale formatting helpers. */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffDays = Math.floor((now - then) / 86_400_000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${diffDays < 14 ? "" : "s"} ago`;
  return formatDate(iso);
}

export function daysUntil(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}

export function formatCompactINR(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)} LPA`;
  return formatINR(amount);
}

/** Privacy helper: sellers are shown as first name + last initial only. */
export function displaySellerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] ?? "";
  const first = parts[0] ?? "";
  const last = parts[parts.length - 1] ?? "";
  return last ? `${first} ${last[0]}.` : first;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Short display name for a college: its short_name if set, else a compact form of the name. */
export function collegeShortName(name: string, shortName?: string | null): string {
  if (shortName) return shortName;
  if (name.length <= 28) return name;
  const upper = name
    .replace(/[^A-Z ]/g, "")
    .replace(/\s+/g, "")
    .trim();
  if (upper.length >= 3 && upper.length <= 8) return upper;
  return name
    .split(" ")
    .slice(0, 3)
    .map((w) => w[0])
    .join("");
}
