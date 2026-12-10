import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useKampnexa } from "@/hooks/useKampnexa";
import { isAuthenticated } from "@/lib/apiClient";
import { initialsOf } from "@/utils/format";
import { homePathFor } from "@/services/authService";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  to: string;
  hash?: string;
}

const NAV: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "Campus Marketplace", to: "/student/marketplace" },
  { label: "Opportunities", to: "/student/opportunities" },
  { label: "About", to: "/", hash: "about" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const state = useKampnexa();
  // Read the session only after mount so the server HTML and the first client render match.
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    setLoggedIn(isAuthenticated());
  }, [state.user]);
  const displayName =
    state.profile?.fullName || state.user?.name || state.user?.username || "Account";
  const dashboardPath = homePathFor(state.user?.role);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              hash={item.hash}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeOptions={{ exact: item.to === "/" && !item.hash }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {loggedIn ? (
            <Link
              to={dashboardPath}
              className="gradient-primary inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium text-primary-foreground shadow-glow transition-opacity hover:opacity-90"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-foreground/20 text-xs font-bold">
                {initialsOf(displayName)}
              </span>
              <span>Dashboard</span>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="gradient-primary inline-flex h-10 items-center rounded-xl px-4 text-sm font-medium text-primary-foreground shadow-glow transition-opacity hover:opacity-90"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
        <button
          className="rounded-lg p-2 text-foreground md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open ? (
        <nav
          className="border-t border-border bg-background px-4 py-3 md:hidden"
          aria-label="Mobile"
        >
          <div className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                hash={item.hash}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary",
                )}
              >
                {item.label}
              </Link>
            ))}
            {loggedIn ? (
              <Link
                to={dashboardPath}
                onClick={() => setOpen(false)}
                className="gradient-primary mt-2 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-medium text-primary-foreground"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-foreground/20 text-xs font-bold">
                  {initialsOf(displayName)}
                </span>
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className="gradient-primary mt-2 rounded-xl px-4 py-2.5 text-center text-sm font-medium text-primary-foreground"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
