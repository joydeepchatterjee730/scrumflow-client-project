import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Flame,
  LineChart as LineChartIcon,
  BarChart2,
  Users,
  ListTodo,
  Mic2,
  AlertTriangle,
  KanbanSquare,
  ArrowRight,
} from "lucide-react";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { createBurndownSeries, createVelocitySeries } from "@/lib/dashboard-metrics";
import { cn } from "@/lib/utils";

export default function ScrumMasterDashboard() {
  const { tasks, sprints, teamMembers, isDemoData, seedBurndown, seedVelocity } = useDashboardData();

  const activeSprint = sprints.find((s) => s.status === "active");
  const sprintTasks = activeSprint ? tasks.filter((t) => t.sprintId === activeSprint.id) : [];

  const burndownData =
    activeSprint && sprintTasks.length > 0
      ? createBurndownSeries(sprintTasks, activeSprint)
      : seedBurndown.map((d) => ({
          day: d.day,
          ideal: d.ideal,
          actual: d.actual,
        }));

  const velocityData =
    createVelocitySeries(sprints, tasks).length >= 2
      ? createVelocitySeries(sprints, tasks)
      : seedVelocity.map((v) => ({ sprint: v.sprint, planned: v.planned, completed: v.completed }));

  const blockers = sprintTasks.filter(
    (t) =>
      (t.priority === "critical" || t.priority === "high") &&
      (t.status === "todo" || t.status === "in_progress"),
  );

  const pending = sprintTasks.filter((t) => t.status === "todo" || t.status === "in_progress");

  const risks = [
    { id: "1", label: "Scope creep", severity: "medium" as const, detail: `${pending.length} items still open mid-sprint` },
    { id: "2", label: "Dependency risk", severity: "low" as const, detail: "Auth service upgrade scheduled Friday" },
  ];

  return (
    <div className="space-y-8 animate-slide-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gradient">Scrum Master</h1>
          <p className="mt-1 text-muted-foreground">Sprint health, flow, and team signals in one view.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" asChild>
            <Link to="/board">Open board</Link>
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
          <span className="font-medium text-foreground">Demo data.</span> Your real sprints and tasks will replace this
          once you start tracking in the app.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2">
            <LineChartIcon className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-lg">Sprint burndown</CardTitle>
              <CardDescription>Ideal vs remaining work</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={burndownData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" interval="preserveStartEnd" />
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
                <Line type="monotone" dataKey="ideal" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" dot={false} name="Ideal" />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  connectNulls
                  name="Actual"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2">
            <BarChart2 className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-lg">Velocity</CardTitle>
              <CardDescription>Planned vs completed</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[280px]">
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
                <Bar dataKey="planned" fill="hsl(var(--muted-foreground))" radius={[6, 6, 0, 0]} opacity={0.4} name="Planned" />
                <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="Done" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Flame className="h-5 w-5 text-orange-500" />
              Blockers
            </CardTitle>
            <CardDescription>High-priority work still in flight</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {blockers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No critical path items flagged.</p>
            ) : (
              blockers.map((t) => (
                <div key={t.id} className="rounded-xl border border-border/50 bg-muted/20 p-3">
                  <p className="font-medium leading-snug">{t.title}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="outline" className="rounded-lg capitalize">
                      {t.status.replace("_", " ")}
                    </Badge>
                    <Badge variant="secondary" className="rounded-lg capitalize">
                      {t.priority}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5 text-primary" />
              Team workload
            </CardTitle>
            <CardDescription>Developers in this sprint</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {teamMembers
              .filter((m) => m.role === "developer")
              .map((dev) => {
                const devTasks = sprintTasks.filter((t) => t.assignee?.id === dev.id);
                const done = devTasks.filter((t) => t.status === "completed").length;
                const pct = devTasks.length ? (done / devTasks.length) * 100 : 0;
                return (
                  <div key={dev.id} className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="text-xs font-semibold">{dev.avatar}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{dev.name}</p>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {done}/{devTasks.length}
                        </span>
                      </div>
                      <Progress value={pct} className="mt-1.5 h-1.5" />
                    </div>
                  </div>
                );
              })}
            {teamMembers.filter((m) => m.role === "developer").length === 0 && (
              <p className="text-sm text-muted-foreground">No developers on the roster.</p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ListTodo className="h-5 w-5 text-primary" />
              Pending tasks
            </CardTitle>
            <CardDescription>Open work in the active sprint</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
            {pending.slice(0, 8).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/10 px-3 py-2 text-sm"
              >
                <span className="min-w-0 truncate">{t.title}</span>
                <Badge variant="outline" className="shrink-0 rounded-md text-[10px] capitalize">
                  {t.status.replace("_", " ")}
                </Badge>
              </div>
            ))}
            {pending.length === 0 && <p className="text-sm text-muted-foreground">Nothing pending — nice work.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-border/60 bg-gradient-to-br from-card/90 to-muted/20 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Mic2 className="h-5 w-5 text-primary" />
              Standup summary
            </CardTitle>
            <CardDescription>Yesterday / today / blockers (sample)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="font-semibold text-foreground">Yesterday</p>
              <p className="text-muted-foreground">
                Team closed {sprintTasks.filter((t) => t.status === "completed").length} tasks; integration tests green.
              </p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Today</p>
              <p className="text-muted-foreground">Focus on burndown recovery and PR queue before EOD.</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Blockers</p>
              <p className="text-muted-foreground">
                {blockers.length ? `${blockers.length} high-priority items need facilitation.` : "None escalated."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Risk alerts
            </CardTitle>
            <CardDescription>Heuristic flags — tune with real analytics later</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {risks.map((r) => (
              <Alert
                key={r.id}
                variant={r.severity === "medium" ? "default" : "default"}
                className="rounded-xl border-amber-500/30 bg-amber-500/5"
              >
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertTitle className="text-sm">{r.label}</AlertTitle>
                <AlertDescription className="text-xs">{r.detail}</AlertDescription>
              </Alert>
            ))}
            <Button variant="outline" className="w-full rounded-xl" asChild>
              <Link to="/discussions">
                <KanbanSquare className="mr-2 h-4 w-4" />
                Discuss in thread
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
