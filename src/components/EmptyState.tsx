import type { LucideIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-secondary/50 px-6 py-14 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {actionLabel &&
        (actionTo ? (
          <Link
            to={actionTo}
            className="gradient-primary mt-6 inline-flex h-10 items-center rounded-xl px-5 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            {actionLabel}
          </Link>
        ) : (
          <button
            onClick={onAction}
            className="gradient-primary mt-6 inline-flex h-10 items-center rounded-xl px-5 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            {actionLabel}
          </button>
        ))}
    </div>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-secondary-foreground">
      {children}
    </p>
  );
}
