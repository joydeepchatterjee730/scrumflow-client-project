import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  CheckSquare,
  GitPullRequest,
  GitCommit,
  Bug,
  Activity,
  HeartPulse,
  Clock,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import { taskMatchesAssignee } from "@/lib/dashboard-metrics";
import { cn } from "@/lib/utils";

const MOCK_PRS = [
  { id: "1", repo: "scrumflow/web", title: "feat: role dashboards & charts", status: "Review", updated: "2h ago" },
  { id: "2", repo: "scrumflow/api", title: "fix: sprint date validation", status: "CI", updated: "5h ago" },
  { id: "3", repo: "scrumflow/web", title: "chore: bump recharts", status: "Open", updated: "1d ago" },
];

const COMMITS_WEEK = [
  { d: "Mon", n: 4 },
  { d: "Tue", n: 7 },
  { d: "Wed", n: 3 },
  { d: "Thu", n: 9 },
  { d: "Fri", n: 6 },
  { d: "Sat", n: 1 },
  { d: "Sun", n: 2 },
];

const RECENT_CHANGES = [
  { file: "src/pages/dashboards/DeveloperDashboard.tsx", type: "edited" as const, time: "12m ago" },
  { file: "backend/app/routes/tasks.py", type: "edited" as const, time: "48m ago" },
  { file: "src/lib/dashboard-metrics.ts", type: "added" as const, time: "2h ago" },
];

export default function DeveloperDashboard() {
  const { user } = useAuth();
  const { tasks, sprints, isDemoData } = useDashboardData();

  const activeSprint = sprints.find((s) => s.status === "active");
  const sprintTasks = activeSprint ? tasks.filter((t) => t.sprintId === activeSprint.id) : [];

  const name = user?.fullName ?? "";
  let assigned = sprintTasks.filter((t) => taskMatchesAssignee(t, name));
  if (assigned.length === 0) {
    assigned = sprintTasks.filter((t) => t.assignee).slice(0, 6);
  }
  const usingFallbackAssignees = name.length > 0 && !sprintTasks.some((t) => taskMatchesAssignee(t, name));

  const commitsToday = 6;

  const bugs = sprintTasks.filter(
    (t) => t.priority === "critical" || /bug|fix|regression/i.test(t.title),
  );

  const codeHealth = 82;

  return (
    <div className="space-y-8 animate-slide-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gradient">Developer</h1>
          <p className="mt-1 text-muted-foreground">Your work, PRs, and code health — synced with the active sprint.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl" asChild>
            <Link to="/board">Board</Link>
          </Button>
          <Button className="rounded-xl bg-gradient-to-r from-primary to-primary/90 shadow-md shadow-primary/20" asChild>
            <Link to="/workspace">
              Live workspace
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
          <span className="font-medium text-foreground">Demo data.</span> Connect tasks to your account name for
          personalized assignment, or keep exploring with sample assignees.
        </div>
      )}

      {usingFallbackAssignees && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-muted-foreground">
          No tasks assigned to <span className="font-medium text-foreground">{name}</span> in this sprint — showing team
          assignments for context.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Commits (today)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{commitsToday}</span>
              <GitCommit className="h-5 w-5 text-primary opacity-80" />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Simulated from Git activity</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open PRs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{MOCK_PRS.length}</span>
              <GitPullRequest className="h-5 w-5 text-primary opacity-80" />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Across connected repos</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Code health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <HeartPulse className="h-8 w-8 text-emerald-500" />
              <div className="flex-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold">{codeHealth}</span>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                </div>
                <Progress value={codeHealth} className="mt-2 h-2" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active sprint</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold leading-tight">{activeSprint?.name ?? "None"}</p>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{activeSprint?.goal ?? "Start a sprint to track work."}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Commit activity</CardTitle>
            <CardDescription>Last 7 days (sample series)</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMMITS_WEEK}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="d" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="n" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="Commits" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bug className="h-5 w-5 text-destructive" />
              Bug tracker
            </CardTitle>
            <CardDescription>Sprint items flagged as defects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {bugs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No bug-shaped work in this sprint.</p>
            ) : (
              bugs.slice(0, 6).map((t) => (
                <div key={t.id} className="rounded-lg border border-border/50 bg-muted/15 px-3 py-2 text-sm">
                  <p className="font-medium leading-snug">{t.title}</p>
                  <Badge variant="outline" className="mt-1 rounded-md capitalize">
                    {t.status.replace("_", " ")}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CheckSquare className="h-5 w-5 text-primary" />
                Assigned tasks
              </CardTitle>
              <CardDescription>In the current sprint</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="rounded-xl" asChild>
              <Link to="/board">Board</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {assigned.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/10 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.storyPoints} pts</p>
                </div>
                <Badge variant="secondary" className="shrink-0 rounded-lg capitalize">
                  {t.status.replace("_", " ")}
                </Badge>
              </div>
            ))}
            {assigned.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">No sprint tasks to show.</p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <GitPullRequest className="h-5 w-5 text-primary" />
              Pull requests
            </CardTitle>
            <CardDescription>Recent file touches — use Repository Sync & GitHub Insights when GITHUB_* is configured</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {MOCK_PRS.map((pr) => (
              <div
                key={pr.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border/50 bg-muted/10 p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{pr.repo}</p>
                  <p className="font-medium leading-snug">{pr.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{pr.updated}</p>
                </div>
                <Badge className="shrink-0 rounded-lg">{pr.status}</Badge>
              </div>
            ))}
            <Button variant="outline" className="w-full rounded-xl" asChild>
              <a href="https://github.com" target="_blank" rel="noreferrer">
                GitHub
                <ExternalLink className="ml-2 h-3.5 w-3.5" />
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-5 w-5 text-primary" />
            Recent changes
          </CardTitle>
          <CardDescription>Simulated file feed — replace with webhook / Git events</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border/60 rounded-xl border border-border/50">
            {RECENT_CHANGES.map((c) => (
              <div key={c.file + c.time} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-mono text-xs">{c.file}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="rounded-md capitalize">
                    {c.type}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{c.time}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
