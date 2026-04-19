import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useActiveProject } from "@/contexts/ActiveProjectContext";
import { formatDistanceToNow } from "date-fns";
import Editor from "@monaco-editor/react";
import {
  Activity,
  Brain,
  Cpu,
  FileCode2,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  GitCommit,
  Hammer,
  LayoutGrid,
  RefreshCw,
  Server,
  Sparkles,
  Users,
  Zap,
  CheckCircle2,
  XCircle,
  Loader2,
  Radio,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import {
  createLiveWorkspaceMock,
  LIVE_FILE_PLACEHOLDER,
  type ChangedFileEvent,
  type LiveWorkspaceSnapshot,
} from "@/lib/live-workspace-data";
import { fetchAiInsights, type AiInsightsPayload } from "@/lib/api";
import { mapAiPayloadToWorkspaceCard } from "@/lib/ai-insights-mapper";
import { LiveMermaidPanel } from "@/components/workspace/LiveMermaidPanel";
import { LiveFileTree } from "@/components/workspace/LiveFileTree";
import { cn } from "@/lib/utils";

const FEED_ROTATION_PATHS = [
  "src/hooks/useTheme.ts",
  "backend/app/config.py",
  "src/lib/api.ts",
  "backend/app/routes/tasks.py",
  "package.json",
  "tailwind.config.ts",
];

function langFromPath(path: string): string {
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".json")) return "json";
  return "typescript";
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent,
}: {
  title: string;
  value: React.ReactNode;
  subtitle?: string;
  icon: typeof Zap;
  accent: string;
}) {
  return (
    <Card
      className={cn(
        "rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl transition-all hover:border-primary/25 hover:shadow-md",
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</CardTitle>
        <div className={cn("rounded-xl p-2", accent)}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

export default function LiveWorkspace() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const canEditCode = user?.role === "developer";

  const { selectedProjectId } = useActiveProject();

  const aiInsightsQuery = useQuery({
    queryKey: ["ai-insights", selectedProjectId],
    queryFn: async () => {
      const res = await fetchAiInsights(selectedProjectId!);
      if (!res.ok) throw new Error("ai-insights");
      return res.json() as AiInsightsPayload;
    },
    enabled: selectedProjectId != null,
    retry: 1,
    staleTime: 120_000,
  });

  const [snapshot] = useState<LiveWorkspaceSnapshot>(() => createLiveWorkspaceMock());
  const [selectedPath, setSelectedPath] = useState<string>("src/App.tsx");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [feed, setFeed] = useState<ChangedFileEvent[]>(() => snapshot.changedFilesSeed);

  const editorValue = overrides[selectedPath] ?? snapshot.fileContents[selectedPath] ?? LIVE_FILE_PLACEHOLDER;

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (!canEditCode || value === undefined) return;
      setOverrides((o) => ({ ...o, [selectedPath]: value }));
    },
    [canEditCode, selectedPath],
  );

  /** Simulated live file events (Phase 3 — replace with WebSocket/GitHub webhook) */
  useEffect(() => {
    const id = window.setInterval(() => {
      const path = FEED_ROTATION_PATHS[Math.floor(Math.random() * FEED_ROTATION_PATHS.length)];
      const change = (["modified", "added", "deleted"] as const)[Math.floor(Math.random() * 3)];
      const author = ["Alex", "Sam", "Jordan", "Taylor"][Math.floor(Math.random() * 4)]!;
      const ev: ChangedFileEvent = {
        id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        path,
        change,
        author,
        at: new Date().toISOString(),
      };
      setFeed((f) => [ev, ...f].slice(0, 28));
    }, 13000);
    return () => window.clearInterval(id);
  }, []);

  const techByCat = useMemo(() => {
    const m: Record<string, typeof snapshot.techStack> = {};
    for (const t of snapshot.techStack) {
      m[t.category] = m[t.category] ?? [];
      m[t.category]!.push(t);
    }
    return m;
  }, [snapshot.techStack]);

  const chartTooltip = {
    contentStyle: {
      backgroundColor: "hsl(var(--card))",
      border: "1px solid hsl(var(--border))",
      borderRadius: 12,
      fontSize: 12,
    },
  };

  const aiCard =
    aiInsightsQuery.data != null ? mapAiPayloadToWorkspaceCard(aiInsightsQuery.data) : null;
  const ai = aiCard ?? snapshot.ai;

  const buildIcon =
    snapshot.kpis.buildStatus === "passing" ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
    ) : snapshot.kpis.buildStatus === "failing" ? (
      <XCircle className="h-4 w-4 text-destructive" />
    ) : (
      <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
    );

  return (
    <div className="space-y-8 animate-slide-in">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Radio className="h-3.5 w-3.5" />
            Live engineering workspace
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gradient">Workspace</h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            KPIs, Git activity, repository tree, Monaco editor, architecture maps, tech stack, live file feed, and AI
            summary — unified for your squad.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="rounded-lg font-mono text-xs">
            {snapshot.repo.owner}/{snapshot.repo.name}
          </Badge>
          <Badge variant="secondary" className="rounded-lg">
            <GitBranch className="mr-1 h-3.5 w-3.5" />
            {snapshot.repo.branch}
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={() => setFeed((f) => [...snapshot.changedFilesSeed])}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Reset feed
          </Button>
        </div>
      </div>

      {/* KPI row — 6 cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard
          title="Commits today"
          value={snapshot.kpis.commitsToday}
          subtitle="Across default branch"
          icon={GitCommit}
          accent="bg-sky-500/15 text-sky-600 dark:text-sky-400"
        />
        <KpiCard
          title="Files changed"
          value={snapshot.kpis.filesChangedWeek}
          subtitle="Last 7 days"
          icon={FileCode2}
          accent="bg-violet-500/15 text-violet-600 dark:text-violet-400"
        />
        <KpiCard
          title="Open PRs"
          value={snapshot.kpis.openPullRequests}
          subtitle="Awaiting review"
          icon={GitPullRequest}
          accent="bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400"
        />
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Build status</CardTitle>
            <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">{buildIcon}</div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-2xl font-bold capitalize">{snapshot.kpis.buildStatus}</div>
            <p className="mt-1 text-xs text-muted-foreground">CI pipeline (mock)</p>
          </CardContent>
        </Card>
        <KpiCard
          title="Active developers"
          value={snapshot.kpis.activeDevelopers}
          subtitle="Contributors this week"
          icon={Users}
          accent="bg-amber-500/15 text-amber-600 dark:text-amber-400"
        />
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Sprint completion</CardTitle>
            <div className="rounded-xl bg-primary/15 p-2 text-primary">
              <Hammer className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{snapshot.kpis.sprintCompletionPct}%</div>
            <Progress value={snapshot.kpis.sprintCompletionPct} className="mt-3 h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Daily commits</CardTitle>
            <CardDescription>Last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={snapshot.dailyCommits}>
                <defs>
                  <linearGradient id="cFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip {...chartTooltip} />
                <Area type="monotone" dataKey="commits" stroke="hsl(var(--primary))" fill="url(#cFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Contributors</CardTitle>
            <CardDescription>Commits by author (sample)</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshot.contributorCommits} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="name" width={56} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="commits" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Repo growth</CardTitle>
            <CardDescription>Tracked files over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={snapshot.repoGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip {...chartTooltip} />
                <Line type="monotone" dataKey="cumulativeFiles" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Tree + Editor */}
        <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl xl:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FolderGit2 className="h-5 w-5 text-primary" />
              Codebase tree
            </CardTitle>
            <CardDescription>Repository layout (demo)</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-2">
            <ScrollArea className="h-[320px] rounded-xl border border-border/50 bg-muted/20 p-3">
              <LiveFileTree nodes={snapshot.fileTree} selectedPath={selectedPath} onSelect={setSelectedPath} />
            </ScrollArea>
            <div className="flex min-h-[320px] flex-col rounded-xl border border-border/50 bg-[#1e1e1e] overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-xs text-zinc-400">
                <span className="truncate font-mono">{selectedPath}</span>
                {canEditCode ? (
                  <Badge className="rounded-md bg-emerald-600/90 text-[10px]">Editable</Badge>
                ) : (
                  <Badge variant="secondary" className="rounded-md text-[10px]">
                    Read-only
                  </Badge>
                )}
              </div>
              <Editor
                key={selectedPath}
                height="280px"
                path={selectedPath}
                language={langFromPath(selectedPath)}
                value={editorValue}
                theme={theme === "dark" ? "vs-dark" : "light"}
                options={{
                  readOnly: !canEditCode,
                  minimap: { enabled: true },
                  fontSize: 13,
                  wordWrap: "on",
                  scrollBeyondLastLine: false,
                  padding: { top: 12 },
                }}
                onChange={handleEditorChange}
              />
            </div>
          </CardContent>
        </Card>

        {/* Mermaid + Tech + Feed + AI */}
        <div className="space-y-6 xl:col-span-3">
          <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <LayoutGrid className="h-5 w-5 text-primary" />
                Architecture
              </CardTitle>
              <CardDescription>Auto-generated Mermaid views</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="frontend" className="w-full">
                <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-muted/50 p-1 lg:grid-cols-4">
                  <TabsTrigger value="frontend" className="rounded-lg text-xs">
                    Frontend flow
                  </TabsTrigger>
                  <TabsTrigger value="backend" className="rounded-lg text-xs">
                    Backend flow
                  </TabsTrigger>
                  <TabsTrigger value="db" className="rounded-lg text-xs">
                    DB relations
                  </TabsTrigger>
                  <TabsTrigger value="api" className="rounded-lg text-xs">
                    API map
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="frontend" className="mt-4 rounded-xl border border-border/50 bg-muted/10 p-2">
                  <LiveMermaidPanel chart={snapshot.mermaid.frontendFlow} />
                </TabsContent>
                <TabsContent value="backend" className="mt-4 rounded-xl border border-border/50 bg-muted/10 p-2">
                  <LiveMermaidPanel chart={snapshot.mermaid.backendFlow} />
                </TabsContent>
                <TabsContent value="db" className="mt-4 rounded-xl border border-border/50 bg-muted/10 p-2">
                  <LiveMermaidPanel chart={snapshot.mermaid.dbRelations} />
                </TabsContent>
                <TabsContent value="api" className="mt-4 rounded-xl border border-border/50 bg-muted/10 p-2">
                  <LiveMermaidPanel chart={snapshot.mermaid.apiMap} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Cpu className="h-5 w-5 text-primary" />
                Tech stack
              </CardTitle>
              <CardDescription>Detected from this repo (static demo)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(["frontend", "backend", "data", "ops"] as const).map((cat) => {
                const items = techByCat[cat];
                if (!items?.length) return null;
                return (
                  <div key={cat}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{cat}</p>
                    <div className="flex flex-wrap gap-2">
                      {items.map((t) => (
                        <Badge key={t.label} variant="secondary" className="rounded-lg px-3 py-1 font-normal">
                          {t.label}
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="rounded-2xl border-border/60 bg-card/80 shadow-sm backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Activity className="h-5 w-5 text-primary" />
                  Changed files
                  <Badge variant="outline" className="ml-auto rounded-lg font-mono text-[10px]">
                    live · {feed.length}
                  </Badge>
                </CardTitle>
                <CardDescription>Simulated stream — wire Webhooks for production</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[280px] pr-3">
                  <div className="space-y-2">
                    {feed.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-col gap-1 rounded-xl border border-border/50 bg-muted/15 px-3 py-2 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant={
                              ev.change === "deleted" ? "destructive" : ev.change === "added" ? "default" : "secondary"
                            }
                            className="rounded-lg capitalize"
                          >
                            {ev.change}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(ev.at), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="break-all font-mono text-xs text-foreground">{ev.path}</p>
                        <p className="text-xs text-muted-foreground">{ev.author}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-primary/20 bg-gradient-to-br from-card/90 via-card/80 to-primary/5 shadow-sm backdrop-blur-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Brain className="h-5 w-5 text-primary" />
                  AI project summary
                </CardTitle>
                <CardDescription>
                  {aiInsightsQuery.isFetching && selectedProjectId
                    ? "Refreshing insights…"
                    : aiCard
                      ? `Live data from /api/ai-insights/${selectedProjectId} (header project switcher).`
                      : !selectedProjectId
                        ? "Create a project to load API-driven insights; showing demo copy below."
                        : "Demo copy until insights load — ensure you are signed in and have at least one project."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Weekly progress
                  </p>
                  <p className="leading-relaxed text-muted-foreground">{ai.weeklyProgress}</p>
                </div>
                <Separator />
                <div>
                  <p className="mb-2 font-semibold text-foreground">Risks</p>
                  <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                    {ai.risks.map((r, i) => (
                      <li key={`${i}-${r.slice(0, 32)}`}>{r}</li>
                    ))}
                  </ul>
                </div>
                <Separator />
                <div>
                  <p className="mb-2 font-semibold text-foreground">Next priorities</p>
                  <ul className="list-inside list-decimal space-y-1 text-muted-foreground">
                    {ai.nextPriorities.map((r, i) => (
                      <li key={`${i}-${r.slice(0, 32)}`}>{r}</li>
                    ))}
                  </ul>
                </div>
                <Separator />
                <div>
                  <p className="mb-1 font-semibold text-foreground">Sprint prediction</p>
                  <p className="leading-relaxed text-muted-foreground">{ai.sprintPrediction}</p>
                </div>
                <p className="pt-1 text-center text-xs">
                  <Link to="/ai-insights" className="font-medium text-primary underline-offset-4 hover:underline">
                    Open full AI Insights
                  </Link>
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 rounded-2xl border border-dashed border-border/60 bg-muted/20 py-6 text-center text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <Server className="h-4 w-4" />
          Backend workspace API: <code className="rounded bg-muted px-1.5 py-0.5 font-mono">GET /api/workspace/{"{id}"}</code>
        </span>
        <span className="inline-flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          Editor {canEditCode ? "unlocked for developers" : "read-only for your role"}
        </span>
      </div>
    </div>
  );
}
