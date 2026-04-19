import { Link } from "react-router-dom";
import { BarChart3, TrendingUp, Github, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Analytics() {
  return (
    <div className="space-y-8 animate-slide-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gradient">Analytics</h1>
        <p className="text-muted-foreground mt-1 max-w-2xl">
          Sprint health, delivery trends, and engineering metrics — your command center for data-driven decisions.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="rounded-2xl border border-border/60 bg-card/80 shadow-sm backdrop-blur-xl transition-all hover:shadow-md hover:border-primary/30">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <TrendingUp className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">Delivery insights</CardTitle>
            <CardDescription>Velocity, throughput, and cycle time will appear here.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Connect your workspace and sprints to unlock predictive charts and team benchmarks.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border/60 bg-card/80 shadow-sm backdrop-blur-xl transition-all hover:shadow-md hover:border-primary/30">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20 text-accent-foreground">
              <Github className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">Repository analytics</CardTitle>
            <CardDescription>Commits, contributors, and code churn.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Deep-dive into GitHub metrics and repo activity in one place.
            </p>
            <Button variant="outline" className="rounded-xl gap-2 w-fit" asChild>
              <Link to="/github-insights">
                Open GitHub Insights
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-dashed border-border/80 bg-muted/30 md:col-span-2 lg:col-span-1">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <BarChart3 className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">Custom reports</CardTitle>
            <CardDescription>Coming soon</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Saved views, exports, and scheduled digests will land in a future release.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
