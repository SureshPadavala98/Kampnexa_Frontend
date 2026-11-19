import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";

export interface FlowStep {
  key: string;
  label: string;
  done: boolean;
  current: boolean;
}

/** Centered shell used by login/signup/verify/complete-profile. */
export function AuthLayout({
  title,
  subtitle,
  children,
  steps,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  steps?: FlowStep[];
  footer?: ReactNode;
}) {
  return (
    <div className="section-tint flex min-h-screen flex-col">
      <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {steps ? (
          <ol className="mb-8 flex items-center justify-center gap-2" aria-label="Signup progress">
            {steps.map((step, i) => (
              <li key={step.key} className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                    step.done
                      ? "bg-success/15 text-success"
                      : step.current
                        ? "gradient-primary text-primary-foreground"
                        : "bg-background text-muted-foreground border border-border",
                  )}
                  aria-current={step.current ? "step" : undefined}
                >
                  {step.done ? "✓" : i + 1}
                </span>
                <span
                  className={cn(
                    "hidden text-xs font-medium sm:inline",
                    step.current ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
                {i < steps.length - 1 ? <span className="h-px w-4 bg-border" aria-hidden /> : null}
              </li>
            ))}
          </ol>
        ) : null}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        {footer ? (
          <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
