import { Link, useLocation } from "react-router-dom";
import { LogOut, Zap, PanelLeftClose, PanelLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { getRoleLabel } from "@/lib/role-config";
import { getSidebarSectionsForRole, isNavItemActive } from "@/lib/navigation-config";

const COLLAPSED_KEY = "scrumflow-sidebar-collapsed";

export interface SidebarNavProps {
  collapsed: boolean;
  onNavigate?: () => void;
  className?: string;
}

export function SidebarNav({ collapsed, onNavigate, className }: SidebarNavProps) {
  const location = useLocation();
  const { user } = useAuth();
  const sections = user ? getSidebarSectionsForRole(user.role) : [];

  return (
    <div className={cn("flex flex-col gap-6 py-2", className)}>
      {sections.map((section) => (
        <div key={section.id}>
          {!collapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/70">
              {section.label}
            </p>
          )}
          <nav className="flex flex-col gap-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(location.pathname, item.path);
              const linkInner = (
                <Link
                  to={item.path}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    "outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    active
                      ? "bg-sidebar-accent/90 text-sidebar-primary shadow-[0_0_0_1px_hsl(var(--sidebar-primary)/0.35),0_0_24px_-4px_hsl(var(--sidebar-primary)/0.45)]"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                    collapsed && "justify-center px-2",
                  )}
                >
                  {active && (
                    <span
                      className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-gradient-to-b from-primary to-accent shadow-[0_0_12px_hsl(var(--primary)/0.8)]"
                      aria-hidden
                    />
                  )}
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
                      active
                        ? "gradient-primary text-primary-foreground shadow-md"
                        : "bg-sidebar-accent/50 text-sidebar-foreground group-hover:bg-sidebar-accent group-hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  {!collapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              );

              if (collapsed) {
                return (
                  <Tooltip key={`${section.id}-${item.path}`} delayDuration={0}>
                    <TooltipTrigger asChild>{linkInner}</TooltipTrigger>
                    <TooltipContent side="right" className="font-medium">
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return <div key={item.path + item.label}>{linkInner}</div>;
            })}
          </nav>
        </div>
      ))}
    </div>
  );
}

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const { user, signOut } = useAuth();
  const initials =
    user?.fullName
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "??";

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  return (
    <aside
      className={cn(
        "relative hidden h-screen shrink-0 flex-col border-r border-sidebar-border/80 bg-sidebar/95 backdrop-blur-xl transition-[width] duration-300 ease-out lg:flex",
        collapsed ? "w-[4.5rem]" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center gap-3 border-b border-sidebar-border/80 px-4",
          collapsed && "justify-center px-2",
        )}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl gradient-primary shadow-lg shadow-primary/25">
          <Zap className="h-5 w-5 text-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold tracking-tight text-sidebar-accent-foreground">ScrumFlow</p>
            <p className="truncate text-xs text-sidebar-foreground">Engineering OS</p>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
        <SidebarNav collapsed={collapsed} />
      </div>

      <div className="border-t border-sidebar-border/80 bg-sidebar/90 p-3">
        <div
          className={cn(
            "mb-3 flex items-center gap-3 rounded-2xl border border-sidebar-border/60 bg-sidebar-accent/40 p-3 backdrop-blur-sm",
            collapsed && "justify-center p-2",
          )}
        >
          <Avatar className="h-10 w-10 shrink-0 ring-2 ring-primary/30">
            <AvatarFallback className="bg-primary/90 text-xs font-semibold text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && user && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{user.fullName}</p>
              <p className="truncate text-xs text-sidebar-foreground">{getRoleLabel(user.role)}</p>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              "h-10 flex-1 rounded-xl text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              collapsed && "flex-1",
            )}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && <span className="ml-1 hidden xl:inline">Collapse</span>}
          </Button>
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={signOut}
                className="h-10 rounded-xl text-sidebar-foreground hover:bg-destructive/15 hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Sign out</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* subtle edge gradient */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-primary/20 to-transparent"
        aria-hidden
      />
    </aside>
  );
}
