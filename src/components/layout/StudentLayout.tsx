import { useEffect } from "react";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Store,
  BriefcaseBusiness,
  FileText,
  Bookmark,
  MessageSquare,
  Bell,
  User,
  SendHorizontal,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { VerificationBadge } from "@/components/StatusBadges";
import { useKampnexa } from "@/hooks/useKampnexa";
import { logoutUser, getCurrentUser } from "@/services/authService";
import { getNotifications } from "@/services/notificationService";
import { isAuthenticated } from "@/lib/apiClient";
import { collegeById, collegeShortName } from "@/data/colleges";
import { initialsOf } from "@/utils/format";
import { cn } from "@/lib/utils";

const SIDEBAR_ITEMS = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "Marketplace", to: "/student/marketplace", icon: Store },
  { label: "Opportunities", to: "/student/opportunities", icon: BriefcaseBusiness },
  { label: "Applications", to: "/student/applications", icon: FileText },
  { label: "Saved", to: "/student/saved", icon: Bookmark },
  { label: "Resume", to: "/student/resume", icon: SendHorizontal },
  { label: "Messages", to: "/student/messages", icon: MessageSquare },
  { label: "Notifications", to: "/student/notifications", icon: Bell },
  { label: "Profile", to: "/student/profile", icon: User },
] as const;

const BOTTOM_NAV = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "Marketplace", to: "/student/marketplace", icon: Store },
  { label: "Opportunities", to: "/student/opportunities", icon: BriefcaseBusiness },
  { label: "Saved", to: "/student/saved", icon: Bookmark },
  { label: "Profile", to: "/student/profile", icon: User },
] as const;

export function StudentLayout() {
  const state = useKampnexa();
  const navigate = useNavigate();
  const unread = state.notifications.filter((n) => !n.read).length;
  const college = state.collegeId ? collegeById(state.collegeId) : null;
  const name = state.profile?.fullName || state.user?.name || state.user?.username || "Student";

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!isAuthenticated()) {
        toast.error("Please log in to access your student portal.");
        navigate({ to: "/login", search: { redirect: window.location.pathname } });
      } else {
        if (!state.user) {
          getCurrentUser();
        }
        getNotifications().catch(() => null);
      }
    }
  }, [navigate, state.user]);

  const handleSignOut = async () => {
    await logoutUser();
    toast.info("Signed out successfully.");
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Logo />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Student">
          {SIDEBAR_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/student/dashboard" }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-primary/10 data-[status=active]:text-primary"
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden />
              <span className="max-w-full truncate">{item.label}</span>
              {item.to === "/student/notifications" && unread > 0 ? (
                <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                  {unread}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="border-t border-border p-4">
          {college ? (
            <p className="mb-1 truncate text-xs text-muted-foreground">
              {collegeShortName(college.name)} · {college.city}
            </p>
          ) : null}
          <VerificationBadge status={state.verification} />
          <div className="mt-3 flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <span className="gradient-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-primary-foreground">
                {initialsOf(name)}
              </span>
              <span className="truncate text-sm font-medium text-foreground">{name}</span>
            </div>
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Logo />
        <div className="flex items-center gap-1"><Link to="/student/messages" aria-label="Messages" className="relative rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"><MessageSquare className="h-5 w-5" /></Link>
          <Link
            to="/student/notifications"
            aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            className="relative rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Bell className="h-5 w-5" />
            {unread > 0 ? (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive"
                aria-hidden
              />
            ) : null}
          </Link>
          <Link
            to="/student/profile"
            aria-label="Profile"
            className="gradient-primary ml-1 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-primary-foreground"
          >
            {initialsOf(name)}
          </Link>
        </div>
      </header>

      {/* Page content */}
      <main className="px-4 pb-24 pt-4 sm:px-6 sm:pt-6 lg:pb-10 lg:pl-72 lg:pr-8">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-border bg-card/95 backdrop-blur lg:hidden"
        aria-label="Primary mobile"
      >
        {BOTTOM_NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/student/dashboard" }}
            className="flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-[10px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary sm:text-[11px]"
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className="max-w-full truncate">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function StudentPageShell({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("space-y-6", className)}>{children}</div>;
}
