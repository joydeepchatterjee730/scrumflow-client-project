/**
 * Legacy flat nav list — primary app shell uses AppSidebar + navigation-config.
 * Kept for any tooling or future reuse; prefer getSidebarSectionsForRole().
 */
import React from "react";
import { SIDEBAR_SECTIONS } from "@/lib/navigation-config";

export interface SidebarItem {
  title: string;
  href: string;
  icon: React.ReactNode;
}

export const sidebarItems: SidebarItem[] = SIDEBAR_SECTIONS.flatMap((section) =>
  section.items.map((item) => ({
    title: item.label,
    href: item.path,
    icon: React.createElement(item.icon, { className: "h-4 w-4" }),
  })),
);

const Sidebar: React.FC = () => null;

export default Sidebar;
