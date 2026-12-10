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
} from "lucide-react";
import { useEffect } from "react";
import { VerificationBadge } from "@/components/StatusBadges";
import { isAuthenticated } from "@/lib/apiClient";
import { getStudentProfile } from "@/services/profileService";
import { getState } from "@/services/store";
import { useKampnexa } from "@/hooks/useKampnexa";
import { collegeShortName } from "@/utils/format";
import { cn } from "@/lib/utils";
import { PortalLayout, type PortalNavItem } from "./PortalLayout";

const SIDEBAR_ITEMS: PortalNavItem[] = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "Marketplace", to: "/student/marketplace", icon: Store },
  { label: "Opportunities", to: "/student/opportunities", icon: BriefcaseBusiness },
  { label: "Applications", to: "/student/applications", icon: FileText },
  { label: "Saved", to: "/student/saved", icon: Bookmark },
  { label: "Resume", to: "/student/resume", icon: SendHorizontal },
  { label: "Messages", to: "/student/messages", icon: MessageSquare, badge: "messages" },
  { label: "Notifications", to: "/student/notifications", icon: Bell, badge: "notifications" },
  { label: "Profile", to: "/student/profile", icon: User },
];

const BOTTOM_NAV: PortalNavItem[] = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "Marketplace", to: "/student/marketplace", icon: Store },
  { label: "Opportunities", to: "/student/opportunities", icon: BriefcaseBusiness },
  { label: "Saved", to: "/student/saved", icon: Bookmark },
  { label: "Profile", to: "/student/profile", icon: User },
];

function StudentSidebarFooter() {
  const state = useKampnexa();
  const college = state.college;
  return (
    <>
      {college ? (
        <p className="mb-1 truncate text-xs text-muted-foreground">
          {collegeShortName(college.name, college.short_name)} · {college.city}
        </p>
      ) : null}
      <VerificationBadge status={state.verification} />
    </>
  );
}

export function StudentLayout() {
  // Refresh the cached college/verification once per visit so the sidebar is never stale.
  useEffect(() => {
    const role = getState().user?.role;
    if (isAuthenticated() && (!role || role === "STUDENT")) getStudentProfile().catch(() => {});
  }, []);

  return (
    <PortalLayout
      role="STUDENT"
      sidebar={SIDEBAR_ITEMS}
      bottomNav={BOTTOM_NAV}
      homePath="/student/dashboard"
      messagesPath="/student/messages"
      notificationsPath="/student/notifications"
      profilePath="/student/profile"
      sidebarFooter={<StudentSidebarFooter />}
      fallbackName="Student"
    />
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
