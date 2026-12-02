import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  MessageSquare,
  Bell,
  Building2,
  PlusCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/kampnexa-badge";
import { useKampnexa } from "@/hooks/useKampnexa";
import { PortalLayout, type PortalNavItem } from "./PortalLayout";

const SIDEBAR_ITEMS: PortalNavItem[] = [
  { label: "Dashboard", to: "/employer/dashboard", icon: LayoutDashboard },
  { label: "Post opportunity", to: "/employer/opportunities/new", icon: PlusCircle },
  { label: "Opportunities", to: "/employer/opportunities", icon: BriefcaseBusiness },
  { label: "Applicants", to: "/employer/applications", icon: Users },
  { label: "Messages", to: "/employer/messages", icon: MessageSquare, badge: "messages" },
  { label: "Notifications", to: "/employer/notifications", icon: Bell, badge: "notifications" },
  { label: "Company profile", to: "/employer/profile", icon: Building2 },
];

const BOTTOM_NAV: PortalNavItem[] = [
  { label: "Dashboard", to: "/employer/dashboard", icon: LayoutDashboard },
  { label: "Jobs", to: "/employer/opportunities", icon: BriefcaseBusiness },
  { label: "Applicants", to: "/employer/applications", icon: Users },
  { label: "Messages", to: "/employer/messages", icon: MessageSquare },
  { label: "Company", to: "/employer/profile", icon: Building2 },
];

function EmployerSidebarFooter() {
  const state = useKampnexa();
  return state.user?.companyName ? (
    <p className="mb-1 truncate text-xs font-medium text-muted-foreground">
      {state.user.companyName}
    </p>
  ) : (
    <Badge tone="neutral">Employer</Badge>
  );
}

export function EmployerLayout() {
  return (
    <PortalLayout
      role="EMPLOYER"
      sidebar={SIDEBAR_ITEMS}
      bottomNav={BOTTOM_NAV}
      homePath="/employer/dashboard"
      messagesPath="/employer/messages"
      notificationsPath="/employer/notifications"
      profilePath="/employer/profile"
      sidebarFooter={<EmployerSidebarFooter />}
      fallbackName="Employer"
    />
  );
}
