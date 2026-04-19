import { useState } from "react";
import { Outlet } from "react-router-dom";
import { AppSidebar, SidebarNav } from "@/components/AppSidebar";
import { AppHeader } from "@/components/AppHeader";
import { ActiveProjectProvider } from "@/contexts/ActiveProjectContext";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Zap } from "lucide-react";

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <ActiveProjectProvider>
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          className="w-[min(100%,20rem)] border-r border-sidebar-border/80 bg-sidebar/98 p-0 backdrop-blur-xl"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center gap-3 border-b border-sidebar-border/80 px-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl gradient-primary shadow-lg shadow-primary/25">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-bold tracking-tight text-sidebar-accent-foreground">ScrumFlow</p>
              <p className="truncate text-xs text-sidebar-foreground">Engineering OS</p>
            </div>
          </div>
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto px-3 py-4">
            <SidebarNav collapsed={false} onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
    </ActiveProjectProvider>
  );
}
