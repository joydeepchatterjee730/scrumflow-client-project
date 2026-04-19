import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  Search,
  Menu,
  Moon,
  Sun,
  ChevronDown,
  User,
  Settings,
  LogOut,
  FolderKanban,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { getRoleLabel } from "@/lib/role-config";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useUnreadNotificationCount, useNotificationPreview, useNotificationMutations } from "@/hooks/use-notifications";
import { useActiveProject } from "@/contexts/ActiveProjectContext";

export interface AppHeaderProps {
  onOpenMobileNav?: () => void;
}

export function AppHeader({ onOpenMobileNav }: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const initials =
    user?.fullName
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "??";

  const { projects, selectedProjectId, setSelectedProjectId, isLoading: projectsLoading } = useActiveProject();

  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const { data: preview } = useNotificationPreview();
  const { markRead } = useNotificationMutations();
  const previewItems = preview?.items ?? [];

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/60 px-4 md:px-6",
        "bg-card/80 backdrop-blur-xl supports-[backdrop-filter]:bg-card/70",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 rounded-xl lg:hidden"
        onClick={onOpenMobileNav}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="hidden min-w-0 md:block">
          <p className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
          <p className="truncate text-sm font-semibold text-foreground">
            {user ? getRoleLabel(user.role) : ""} · Overview
          </p>
        </div>

        <div className="mx-auto hidden w-full max-w-md lg:mx-0 lg:max-w-lg">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search tasks, people, docs…"
              className={cn(
                "h-10 w-full rounded-2xl border border-border/80 bg-muted/40 pl-10 pr-4 text-sm",
                "placeholder:text-muted-foreground",
                "outline-none transition-all focus:border-primary/50 focus:bg-background focus:ring-2 focus:ring-primary/25",
              )}
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border/80 bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
              ⌘K
            </kbd>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="hidden w-[min(100%,11rem)] sm:block md:w-48 lg:w-56">
          <Select
            value={selectedProjectId != null ? String(selectedProjectId) : ""}
            onValueChange={(v) => setSelectedProjectId(Number(v))}
            disabled={projectsLoading || projects.length === 0}
          >
            <SelectTrigger className="h-10 rounded-2xl border-border/80 bg-muted/30 text-left text-sm shadow-sm">
              <div className="flex items-center gap-2 truncate">
                <FolderKanban className="h-4 w-4 shrink-0 text-primary" />
                <SelectValue placeholder={projects.length ? "Project" : "No projects"} />
              </div>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {projects.map((p) => (
                <SelectItem key={p.id} value={String(p.id)} className="rounded-lg">
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="rounded-xl text-muted-foreground hover:text-foreground"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative rounded-xl text-muted-foreground hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -right-0.5 -top-0.5 h-5 min-w-[1.15rem] justify-center px-1 text-[10px] leading-none"
                >
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-96 max-w-[calc(100vw-2rem)] rounded-2xl p-0">
            <div className="border-b border-border/60 px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              <p className="text-xs text-muted-foreground">
                {unreadCount === 0 ? "You're all caught up." : `${unreadCount} unread`}
              </p>
            </div>
            {previewItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <Sparkles className="h-8 w-8 text-muted-foreground/60" />
                <p className="text-sm text-muted-foreground">No notifications yet</p>
              </div>
            ) : (
              <div className="max-h-[min(60vh,22rem)] overflow-y-auto py-1">
                {previewItems.map((n) => (
                  <DropdownMenuItem
                    key={n.id}
                    className="cursor-pointer flex-col items-start gap-1 rounded-none px-4 py-3"
                    onSelect={() => {
                      if (!n.is_read) markRead.mutate(n.id);
                    }}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <span className="line-clamp-2 text-left text-sm leading-snug">{n.message}</span>
                      {!n.is_read && (
                        <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden />
                      )}
                    </div>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {n.type.replace(/_/g, " ")} ·{" "}
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </span>
                  </DropdownMenuItem>
                ))}
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer rounded-none py-3">
              <Link to="/notifications" className="w-full justify-center text-center text-sm font-medium text-primary">
                View all notifications
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="hidden h-10 gap-2 rounded-2xl pl-2 pr-3 sm:flex"
              aria-label="Account menu"
            >
              <Avatar className="h-8 w-8 ring-2 ring-primary/25">
                <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[8rem] truncate text-left text-sm font-medium lg:inline">
                {user?.fullName ?? "Account"}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.fullName}</p>
                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer rounded-lg">
              <Link to="/profile" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer rounded-lg">
              <Link to="/settings" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer rounded-lg text-destructive focus:text-destructive"
              onClick={signOut}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-xl sm:hidden" aria-label="Account menu">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.fullName}</p>
                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="px-2 pb-2">
              <p className="mb-1 text-xs font-medium text-muted-foreground">Project</p>
              <Select
                value={selectedProjectId != null ? String(selectedProjectId) : ""}
                onValueChange={(v) => setSelectedProjectId(Number(v))}
                disabled={projectsLoading || projects.length === 0}
              >
                <SelectTrigger className="h-9 w-full rounded-xl">
                  <SelectValue placeholder={projects.length ? "Project" : "No projects"} />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DropdownMenuItem asChild className="cursor-pointer rounded-lg">
              <Link to="/profile">Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer rounded-lg">
              <Link to="/settings">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={signOut}>
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
