import { useState } from "react";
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
 * Image tile for marketplace listings. Shows the real uploaded photo if available,
 * with a category-gradient fallback if no image is present or if image fails to load.
 */
export function ListingImageTile({
  category,
  title,
  imageUrl,
  className,
  iconSize = 48,
}: {
  category: ListingCategory;
  title: string;
  imageUrl?: string | null;
  className?: string;
  iconSize?: number;
}) {
  const [imgError, setImgError] = useState(false);
  const Icon = CATEGORY_ICONS[category] || Package;

  if (imageUrl && !imgError) {
    return (
      <div className={cn("relative overflow-hidden bg-secondary/50", className)}>
        <img
          src={imageUrl}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setImgError(true)}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${title} — ${category} listing placeholder`}
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-gradient-to-br transition-transform duration-300 group-hover:scale-105",
        TILE_GRADIENTS[category] || TILE_GRADIENTS.other,
        className,
      )}
    >
      <Icon className="text-white/85" style={{ width: iconSize, height: iconSize }} aria-hidden />
    </div>
  );
}
