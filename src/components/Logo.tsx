import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** Kampnexa logo: custom K mark + wordmark. */
export function Logo({ className, markOnly = false }: { className?: string; markOnly?: boolean }) {
  return (
    <Link
      to="/"
      className={cn("inline-flex items-center gap-2", className)}
      aria-label="Kampnexa home"
    >
      <span
        className="gradient-primary flex h-9 w-9 items-center justify-center rounded-xl shadow-glow"
        aria-hidden
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M8 4v16M8 12l7.5-8M8 12l7.5 8"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary-foreground"
          />
          <circle
            cx="16.5"
            cy="12"
            r="2.1"
            fill="currentColor"
            className="text-primary-foreground/90"
          />
        </svg>
      </span>
      {!markOnly && (
        <span className="font-display text-xl font-bold tracking-tight text-foreground">
          Kampnexa
        </span>
      )}
    </Link>
  );
}
