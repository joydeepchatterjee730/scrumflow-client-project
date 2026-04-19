import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  ComposedChart,
  Line,
} from "recharts";
import {
  Target,
  Rocket,
  CalendarClock,
  Wallet,
  TrendingUp,
  ListOrdered,
  Sparkles,
  ArrowRight,
  Milestone,
} from "lucide-react";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { compareTasksByPriority, createVelocitySeries } from "@/lib/dashboard-metrics";
import { cn } from "@/lib/utils";

const BUDGET = { spent: 124500, cap: 180000 };

export default function ProductOwnerDashboard() {
  const { tasks, sprints, isDemoData, seedVelocity } = useDashboardData();

  const activeSprint = sprints.find((s) => s.status === "active");
  const backlogTasks = tasks.filter((t) => t.status !== "completed").sort(compareTasksByPriority);
  const topBacklog = backlogTasks.slice(0, 7);

  const totalPts = tasks.reduce((a, t) => a + t.storyPoints, 0);
  const donePts = tasks.filter((t) => t.status === "completed").reduce((a, t) => a + t.storyPoints, 0);
  const roadmapPct = totalPts > 0 ? Math.round((donePts / totalPts) * 100) : 0;

  const velocityData =
    createVelocitySeries(sprints, tasks).length >= 2
      ? createVelocitySeries(sprints, tasks)
      : seedVelocity.map((v) => ({ sprint: v.sprint, planned: v.planned, completed: v.completed }));

  const releaseTimeline = sprints
    .filter((s) => s.status !== "completed")
    .slice(0, 4)
    .map((s) => ({
      name: s.name,
      end: s.endDate,
      goal: s.goal,
      status: s.status,
    }));

  const roadmapCurve = [
    { m: "Jan", planned: 20, done: 12 },
    { m: "Feb", planned: 35, done: 28 },
    { m: "Mar", planned: 45, done: 32 },
    { m: "Q2", planned: 60, done: roadmapPct },
  ];

  return (
    <div className="space-y-8 animate-slide-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gradient">Product Owner</h1>
          <p className="mt-1 text-muted-foreground">
            Roadmap health, delivery goals, and backlog priorities at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" asChild>
            <Link to="/backlog">Open backlog</Link>
          </Button>
          <Button className="rounded-xl bg-gradient-to-r from-primary to-primary/90 shadow-md shadow-primary/20" asChild>
            <Link to="/sprints">
              Sprints
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {isDemoData && (
        <div
          className={cn(
            "rounded-2xl border border-dashed border-primary/35 bg-primary/5 px-4 py-3 text-sm",
            "text-muted-foreground backdrop-blur-sm",
          )}
        >
          <span className="font-medium text-foreground">Demo data.</span> Add your own tasks and sprints in Backlog and
          Sprints — this dashboard will switch to live metrics automatically.
        </div>
      )}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Roadmap progress</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{roadmapPct}%</div>
            <p className="text-xs text-muted-foreground">
              {donePts} / {totalPts || "—"} story points delivered
            </p>
            <Progress value={roadmapPct} className="mt-3 h-2" />
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sprint goal</CardTitle>
            <Rocket className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <p className="line-clamp-3 text-sm font-medium leading-relaxed">
              {activeSprint?.goal ?? "No active sprint — plan the next increment in Sprints."}
            </p>
            {activeSprint && (
              <Badge variant="secondary" className="mt-3 rounded-lg">
                {activeSprint.name}
              </Badge>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Budget summary</CardTitle>
            <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(BUDGET.spent / 1000).toFixed(1)}k
              <span className="text-lg font-normal text-muted-foreground">
                {" "}
                / ${(BUDGET.cap / 1000).toFixed(0)}k
              </span>
            </div>
            <Progress value={(BUDGET.spent / BUDGET.cap) * 100} className="mt-3 h-2" />
            <p className="mt-2 text-xs text-muted-foreground">Engineering & design burn (sample)</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team velocity</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {velocityData.length
                ? velocityData[velocityData.length - 1].completed
                : "—"}
            </div>
            <p className="text-xs text-muted-foreground">Story points completed (latest sprint)</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Release timeline</CardTitle>
            <CardDescription>Upcoming milestones tied to sprint cadence</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {releaseTimeline.length === 0 ? (
              <p className="text-sm text-muted-foreground">Create planned sprints to populate this timeline.</p>
            ) : (
              releaseTimeline.map((item) => (
                <div
                  key={item.name}
                  className="flex items-start gap-4 rounded-xl border border-border/50 bg-muted/20 p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{item.name}</p>
                      <Badge variant="outline" className="rounded-lg capitalize">
                        {item.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">Ends {item.end}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.goal}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-gradient-to-b from-card/90 to-primary/5 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              AI suggestions
            </CardTitle>
            <CardDescription>Mock insights — connect an API key later for live analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-xl border border-border/40 bg-background/50 p-3">
              <p className="font-medium text-foreground">De-risk Sprint {activeSprint?.name ?? "next"}</p>
              <p className="mt-1 text-muted-foreground">
                Two critical items lack owners — assign before mid-sprint to protect the goal.
              </p>
            </div>
            <div className="rounded-xl border border-border/40 bg-background/50 p-3">
              <p className="font-medium text-foreground">Backlog hygiene</p>
              <p className="mt-1 text-muted-foreground">
                {backlogTasks.filter((t) => t.priority === "critical").length} critical stories waiting — consider
                splitting or sequencing.
              </p>
            </div>
            <div className="rounded-xl border border-border/40 bg-background/50 p-3">
              <p className="font-medium text-foreground">Stakeholder update</p>
              <p className="mt-1 text-muted-foreground">
                Velocity is stable — good moment to preview the next release narrative for leadership.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-lg">Roadmap trajectory</CardTitle>
            <CardDescription>Planned vs delivered themes (sample curve)</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={roadmapCurve}>
                <defs>
                  <linearGradient id="fillDone" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="m" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="done"
                  stroke="hsl(var(--primary))"
                  fill="url(#fillDone)"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="planned"
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-lg">Velocity trend</CardTitle>
            <CardDescription>Planned vs completed points by sprint</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={velocityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="sprint" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="planned" fill="hsl(var(--muted-foreground))" radius={[6, 6, 0, 0]} opacity={0.45} />
                <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ListOrdered className="h-5 w-5 text-primary" />
              Priority backlog
            </CardTitle>
            <CardDescription>Highest impact items first</CardDescription>
          </div>
          <Button variant="ghost" size="sm" className="rounded-xl" asChild>
            <Link to="/backlog">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {topBacklog.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/15 px-4 py-3 transition-colors hover:bg-muted/25"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Milestone className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.storyPoints} pts</p>
                  </div>
                </div>
                <Badge
                  variant={t.priority === "critical" ? "destructive" : "secondary"}
                  className="shrink-0 rounded-lg capitalize"
                >
                  {t.priority}
                </Badge>
              </div>
            ))}
            {topBacklog.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No backlog items yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
