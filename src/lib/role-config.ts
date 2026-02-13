import {
  LayoutDashboard,
  KanbanSquare,
  ListTodo,
  Zap,
  MessageSquare,
  Settings,
  Users,
  UserCircle,
  Store,
  type LucideIcon,
} from "lucide-react";
import { type AppRole } from "@/contexts/AuthContext";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  path: string;
}

const commonItems: NavItem[] = [
  { label: "Profile", icon: UserCircle, path: "/profile" },
  { label: "Marketplace", icon: Store, path: "/marketplace" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

const scrumMasterNav: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Sprints", icon: Zap, path: "/sprints" },
  { label: "Board", icon: KanbanSquare, path: "/board" },
  { label: "Team", icon: Users, path: "/team" },
  { label: "Discussions", icon: MessageSquare, path: "/discussions" },
  ...commonItems,
];

const productOwnerNav: NavItem[] = [
  { label: "Backlog", icon: ListTodo, path: "/" },
  { label: "Sprints", icon: Zap, path: "/sprints" },
  { label: "Discussions", icon: MessageSquare, path: "/discussions" },
  ...commonItems,
];

const developerNav: NavItem[] = [
  { label: "My Tasks", icon: KanbanSquare, path: "/" },
  { label: "Backlog", icon: ListTodo, path: "/backlog" },
  { label: "Discussions", icon: MessageSquare, path: "/discussions" },
  ...commonItems,
];

const freelancerNav: NavItem[] = [
  { label: "My Tasks", icon: KanbanSquare, path: "/" },
  { label: "Marketplace", icon: Store, path: "/marketplace" },
  { label: "Profile", icon: UserCircle, path: "/profile" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export function getNavItems(role: AppRole): NavItem[] {
  switch (role) {
    case "scrum_master": return scrumMasterNav;
    case "product_owner": return productOwnerNav;
    case "developer": return developerNav;
    case "freelancer": return freelancerNav;
    case "admin": return scrumMasterNav;
  }
}

export function getRoleLabel(role: AppRole): string {
  switch (role) {
    case "scrum_master": return "Scrum Master";
    case "product_owner": return "Product Owner";
    case "developer": return "Developer";
    case "freelancer": return "Freelancer";
    case "admin": return "Admin";
  }
}
