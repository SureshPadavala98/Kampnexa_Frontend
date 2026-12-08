import { useState } from "react";
import { initialsOf } from "@/utils/format";
import { cn } from "@/lib/utils";

/** The company's uploaded logo, or its initials on the brand gradient when there is none. */
export function CompanyLogo({
  company,
  logoUrl,
  className,
}: {
  company: string;
  logoUrl?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (logoUrl && !failed) {
    return (
      <img
        src={logoUrl}
        alt={`${company} logo`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn(
          "shrink-0 rounded-xl border border-border bg-white object-contain p-1",
          className,
        )}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "gradient-primary flex shrink-0 items-center justify-center rounded-xl font-display font-bold text-primary-foreground",
        className,
      )}
    >
      {initialsOf(company)}
    </span>
  );
}
