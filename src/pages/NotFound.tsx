import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Home, Search, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthShell, AuthBrandLink } from "@/components/auth/AuthShell";
import { cn } from "@/lib/utils";

export default function NotFound() {
  const location = useLocation();

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.warn("[404] No route for:", location.pathname);
    }
  }, [location.pathname]);

  return (
    <AuthShell maxWidthClassName="max-w-lg">
      <Card
        className={cn(
          "w-full animate-slide-in rounded-2xl border border-border/60 bg-card/75 shadow-2xl shadow-primary/5 backdrop-blur-2xl",
          "dark:border-white/10 dark:bg-card/55",
        )}
      >
        <CardHeader className="space-y-3 pb-2 text-center">
          <div className="flex justify-center">
            <AuthBrandLink />
          </div>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-accent/15 text-primary ring-1 ring-primary/20">
            <Search className="h-8 w-8 opacity-90" />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Error 404</p>
          <CardTitle className="text-3xl font-bold tracking-tight">This page doesn&apos;t exist</CardTitle>
          <CardDescription className="text-base">
            The URL <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-sm text-foreground">{location.pathname}</span>{" "}
            isn&apos;t part of ScrumFlow yet.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
          <Button className="h-11 flex-1 rounded-xl bg-gradient-to-r from-primary to-primary/90 font-semibold shadow-lg shadow-primary/25 sm:flex-initial sm:px-8" asChild>
            <Link to="/">
              <Home className="mr-2 h-4 w-4" />
              Back to dashboard
            </Link>
          </Button>
          <Button variant="outline" className="h-11 flex-1 rounded-xl border-border/80 bg-background/50 backdrop-blur-sm sm:flex-initial sm:px-8" asChild>
            <Link to="/landing">
              Marketing site
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      <p className="mt-8 text-center text-xs text-muted-foreground">
        If you followed a link from the app, try refreshing or contact your workspace admin.
      </p>
    </AuthShell>
  );
}
