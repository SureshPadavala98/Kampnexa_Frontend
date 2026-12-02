import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { LogOut, Bell, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { useKampnexa } from "@/hooks/useKampnexa";
import { logoutUser, getCurrentUser, homePathFor } from "@/services/authService";
import { getNotifications } from "@/services/notificationService";
import { refreshUnreadMessages } from "@/services/chatService";
import { isAuthenticated, SESSION_EXPIRED_EVENT } from "@/lib/apiClient";
import type { UserRole } from "@/services/store";
import { initialsOf } from "@/utils/format";

export interface PortalNavItem {
  label: string;
  to: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  badge?: "notifications" | "messages";
}

const POLL_MS = 30_000;

/**
 * Authenticated app shell (sidebar on desktop, top bar + bottom nav on mobile).
 * Redirects visitors to login, sends users of the other role to their own portal,
 * and keeps unread notification / message badges fresh.
 */
export function PortalLayout({
  role,
  sidebar,
  bottomNav,
  homePath,
  messagesPath,
  notificationsPath,
  profilePath,
  sidebarFooter,
  fallbackName,
}: {
  role: UserRole;
  sidebar: readonly PortalNavItem[];
  bottomNav: readonly PortalNavItem[];
  homePath: string;
  messagesPath: string;
  notificationsPath: string;
  profilePath: string;
  sidebarFooter?: ReactNode;
  fallbackName: string;
}) {
  const state = useKampnexa();
  const navigate = useNavigate();
  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const unreadMessages = state.unreadMessages;
  const name =
    (role === "STUDENT" ? state.profile?.fullName : undefined) ||
    state.user?.name ||
    state.user?.username ||
    fallbackName;
  const checkedUser = useRef(false);

  // Auth + role guard.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isAuthenticated()) {
      toast.error("Please log in to continue.");
      navigate({ to: "/login", search: { redirect: window.location.pathname } });
      return;
    }
    const userRole = state.user?.role;
    if (userRole && userRole !== role) {
      navigate({ to: homePathFor(userRole) });
      return;
    }
    if (!checkedUser.current) {
      checkedUser.current = true;
      getCurrentUser().then((user) => {
        if (!user) {
          // Only a 401 clears the tokens; a network blip should not sign the user out.
          if (!isAuthenticated())
            navigate({ to: "/login", search: { redirect: window.location.pathname } });
        } else if (user.role !== role) {
          navigate({ to: homePathFor(user.role) });
        }
      });
    }
  }, [navigate, role, state.user?.role]);

  // Session expiry from any API call.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onExpired = () => {
      toast.error("Your session has expired. Please log in again.");
      navigate({ to: "/login", search: { redirect: window.location.pathname } });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [navigate]);

  // Badges: refresh now, then poll while the tab is visible.
  useEffect(() => {
    if (typeof window === "undefined" || !isAuthenticated()) return;
    const refresh = () => {
      if (document.visibilityState !== "visible" || !isAuthenticated()) return;
      getNotifications().catch(() => null);
      refreshUnreadMessages().catch(() => null);
    };
    refresh();
    const timer = window.setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const handleSignOut = async () => {
    await logoutUser();
    toast.info("Signed out successfully.");
    navigate({ to: "/" });
  };

  const badgeFor = (item: PortalNavItem) =>
    item.badge === "notifications"
      ? unreadNotifications
      : item.badge === "messages"
        ? unreadMessages
        : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Logo />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main">
          {sidebar.map((item) => {
            const count = badgeFor(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === homePath }}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-primary/10 data-[status=active]:text-primary"
              >
                <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden />
                <span className="max-w-full truncate">{item.label}</span>
                {count > 0 ? (
                  <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                    {count > 99 ? "99+" : count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-4">
          {sidebarFooter}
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
        <div className="flex items-center gap-1">
          <Link
            to={messagesPath}
            aria-label={`Messages${unreadMessages ? `, ${unreadMessages} unread` : ""}`}
            className="relative rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <MessageSquare className="h-5 w-5" />
            {unreadMessages > 0 ? (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive"
                aria-hidden
              />
            ) : null}
          </Link>
          <Link
            to={notificationsPath}
            aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
            className="relative rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifications > 0 ? (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive"
                aria-hidden
              />
            ) : null}
          </Link>
          <Link
            to={profilePath}
            aria-label="Profile"
            className="gradient-primary ml-1 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-primary-foreground"
          >
            {initialsOf(name)}
          </Link>
          <button
            onClick={handleSignOut}
            aria-label="Sign out"
            className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
          </button>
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
        {bottomNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === homePath }}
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
