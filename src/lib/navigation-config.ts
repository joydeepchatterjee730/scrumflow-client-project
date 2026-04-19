import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Zap,
  KanbanSquare,
  ListTodo,
  BarChart3,
  Github,
  Code,
  Package,
  Brain,
  MessageSquare,
  Users,
  Store,
  UserCircle,
  Settings,
  CalendarRange,
  FolderGit2,
  Bell,
  Timer,
} from "lucide-react";
import type { AppRole } from "@/contexts/AuthContext";

export interface SidebarNavItemDef {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Omit to allow all authenticated roles */
  roles?: AppRole[];
}

export interface SidebarSectionDef {
  id: string;
  label: string;
  items: SidebarNavItemDef[];
}

export const SIDEBAR_SECTIONS: SidebarSectionDef[] = [
  {
    id: "main",
    label: "Main",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard },
      { label: "Live Workspace", path: "/workspace", icon: Zap },
      {
        label: "Sprint Board",
        path: "/board",
        icon: KanbanSquare,
        roles: ["scrum_master", "admin", "developer", "freelancer"],
      },
      {
        label: "Sprints",
        path: "/sprints",
        icon: CalendarRange,
        roles: ["scrum_master", "admin", "product_owner"],
      },
      {
        label: "Backlog",
        path: "/backlog",
        icon: ListTodo,
        roles: ["scrum_master", "admin", "product_owner", "developer"],
      },
      { label: "Analytics", path: "/analytics", icon: BarChart3 },
      { label: "Time tracking", path: "/time", icon: Timer },
    ],
  },
  {
    id: "development",
    label: "Development",
    items: [
      { label: "GitHub Insights", path: "/github-insights", icon: Github },
      { label: "Repository Sync", path: "/repository", icon: FolderGit2 },
      { label: "Codebase Explorer", path: "/codebase", icon: Code },
      { label: "Architecture Viewer", path: "/architecture", icon: Package },
      { label: "AI Insights", path: "/ai-insights", icon: Brain },
    ],
  },
  {
    id: "collaboration",
    label: "Collaboration",
    items: [
      { label: "Discussions", path: "/discussions", icon: MessageSquare },
      {
        label: "Team",
        path: "/team",
        icon: Users,
        roles: ["scrum_master", "admin"],
      },
      { label: "Marketplace", path: "/marketplace", icon: Store },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [
      { label: "Notifications", path: "/notifications", icon: Bell },
      { label: "Profile", path: "/profile", icon: UserCircle },
      { label: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

export function getSidebarSectionsForRole(role: AppRole): SidebarSectionDef[] {
  return SIDEBAR_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.roles || item.roles.includes(role)),
  })).filter((s) => s.items.length > 0);
}

export function isNavItemActive(pathname: string, path: string): boolean {
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

export type { LucideIcon };
