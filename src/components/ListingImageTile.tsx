import {
  BookOpen,
  Laptop,
  Shirt,
  BedDouble,
  Trophy,
  Bike,
  FlaskConical,
  Package,
  type LucideIcon,
} from "lucide-react";
import type { ListingCategory } from "@/data/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<ListingCategory, LucideIcon> = {
  books: BookOpen,
  electronics: Laptop,
  fashion: Shirt,
  hostel: BedDouble,
  sports: Trophy,
  cycles: Bike,
  lab: FlaskConical,
  other: Package,
};

const TILE_GRADIENTS: Record<ListingCategory, string> = {
  books: "from-indigo-500/80 to-blue-500/80",
  electronics: "from-violet-500/80 to-indigo-500/80",
  fashion: "from-blue-500/80 to-cyan-500/80",
  hostel: "from-violet-400/80 to-purple-500/80",
  sports: "from-blue-400/80 to-indigo-500/80",
  cycles: "from-cyan-500/80 to-blue-600/80",
  lab: "from-indigo-400/80 to-violet-600/80",
  other: "from-slate-400/80 to-indigo-500/80",
};

/**
 * Placeholder tile for listings without photos: a category-colored gradient
 * with the category icon. Doubles as the broken-image fallback.
 */
export function ListingImageTile({
  category,
  title,
  className,
  iconSize = 48,
}: {
  category: ListingCategory;
  title: string;
  className?: string;
  iconSize?: number;
}) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <div
      role="img"
      aria-label={`${title} — ${category} listing image placeholder`}
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-gradient-to-br",
        TILE_GRADIENTS[category],
        className,
      )}
    >
      <Icon className="text-white/85" style={{ width: iconSize, height: iconSize }} aria-hidden />
    </div>
  );
}
