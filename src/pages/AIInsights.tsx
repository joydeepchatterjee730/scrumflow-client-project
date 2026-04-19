/**
 * AI Insights — project-scoped analysis from `GET /api/ai-insights/{projectId}`.
 */
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Brain,
  TrendingUp,
  AlertTriangle,
  Users,
  Target,
  Clock,
  Zap,
  BarChart3,
  Shield,
  Sparkles,
  CheckCircle,
  RefreshCw,
  Download,
  FolderKanban,
} from "lucide-react";
import { fetchAiInsights, type AiInsightsPayload } from "@/lib/api";
import { Skeleton } from "@/components/ui/loading-skeleton";
import { useActiveProject } from "@/contexts/ActiveProjectContext";

function parseError(res: Response, body: unknown): string {
  if (typeof body === "object" && body !== null && "detail" in body) {
    const d = (body as { detail: unknown }).detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return d.map((x) => JSON.stringify(x)).join(", ");
  }
  return res.statusText || "Request failed";
}

const AIInsights: React.FC = () => {
  const {
    projects,
    selectedProjectId: projectId,
    setSelectedProjectId,
    isLoading: projectsLoading,
    error: projectsErr,
    refetchProjects,
  } = useActiveProject();

  const insightsQuery = useQuery({
    queryKey: ["ai-insights", projectId],
    queryFn: async () => {
      const res = await fetchAiInsights(projectId!);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(parseError(res, body));
      return body as AiInsightsPayload;
    },
    enabled: projectId != null,
  });

  const data = insightsQuery.data;
  const loading = projectsLoading || (projectId != null && insightsQuery.isLoading);
  const refreshing = insightsQuery.isFetching && !insightsQuery.isLoading;
  const error =
    projectsErr?.message ||
    (insightsQuery.isError && projectId != null ? (insightsQuery.error as Error).message : null);

  const handleRefresh = () => {
    if (projectId != null) void insightsQuery.refetch();
  };

  const handleExport = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-insights-project-${projectId ?? "unknown"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/20";
      case "medium":
        return "text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20";
      case "low":
        return "text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20";
      default:
        return "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900/20";
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "text-green-600";
    if (confidence >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "weekly_summary":
        return <BarChart3 className="h-5 w-5" />;
      case "risk_analysis":
        return <AlertTriangle className="h-5 w-5" />;
      case "sprint_prediction":
        return <Target className="h-5 w-5" />;
      case "workload_balance":
        return <Users className="h-5 w-5" />;
      case "priority_suggestions":
        return <Zap className="h-5 w-5" />;
      case "code_health":
        return <Shield className="h-5 w-5" />;
      default:
        return <Brain className="h-5 w-5" />;
    }
  };

  if (projectsLoading && !projects.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-6 dark:from-purple-900/20 dark:to-blue-900/20">
        <Skeleton className="mx-auto mb-6 h-14 max-w-2xl rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (projectsErr) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
        <AlertTriangle className="h-14 w-14 text-destructive" />
        <h1 className="text-xl font-semibold">Could not load projects</h1>
        <p className="max-w-md text-muted-foreground">{projectsErr.message ?? "Check your session and API URL."}</p>
        <Button type="button" onClick={() => refetchProjects()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!projects.length) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
        <FolderKanban className="h-14 w-14 text-muted-foreground" />
        <h1 className="text-xl font-semibold">No projects yet</h1>
        <p className="max-w-md text-muted-foreground">
          Create a project in the API or app, then return here for AI-style insights driven by your tasks, sprints, and
          linked repository activity.
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8">
        <AlertTriangle className="h-14 w-14 text-destructive" />
        <p className="text-lg font-medium text-destructive">{error}</p>
        <Button type="button" onClick={() => insightsQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <Brain className="mx-auto mb-4 h-16 w-16 animate-pulse text-blue-500" />
          <p className="text-lg font-medium text-gray-900 dark:text-white">Analyzing project data…</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading insights from the API</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
      <div className="p-6">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-r from-purple-500 to-blue-600">
              <Brain className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Insights</h1>
              <p className="text-gray-500 dark:text-gray-400">Heuristics from tasks, sprints, and repo signals — not an external LLM.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-[12rem] items-center gap-2">
              <FolderKanban className="h-4 w-4 shrink-0 text-muted-foreground" />
              <Select
                value={projectId != null ? String(projectId) : undefined}
                onValueChange={(v) => setSelectedProjectId(Number(v))}
              >
                <SelectTrigger className="rounded-xl border-border/80 bg-background/80">
                  <SelectValue placeholder="Project" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {data.summary.confidence_score}% confidence
              </span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export JSON
            </Button>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          <Card className="border-blue-200/50 bg-gradient-to-br from-blue-50 to-blue-100 dark:border-blue-700/50 dark:from-blue-900/20 dark:to-blue-800/20">
            <CardContent className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="rounded-lg bg-blue-500/20 p-2">
                  <Brain className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <Badge variant="outline" className="text-sm">
                  {data.summary.total_insights} total
                </Badge>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.summary.total_insights}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Insight blocks</p>
            </CardContent>
          </Card>

          <Card className="border-red-200/50 bg-gradient-to-br from-red-50 to-red-100 dark:border-red-700/50 dark:from-red-900/20 dark:to-red-800/20">
            <CardContent className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="rounded-lg bg-red-500/20 p-2">
                  <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
                <Badge variant="destructive" className="text-sm">
                  {data.summary.high_priority} high
                </Badge>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.summary.high_priority}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">High priority</p>
            </CardContent>
          </Card>

          <Card className="border-yellow-200/50 bg-gradient-to-br from-yellow-50 to-yellow-100 dark:border-yellow-700/50 dark:from-yellow-900/20 dark:to-yellow-800/20">
            <CardContent className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="rounded-lg bg-yellow-500/20 p-2">
                  <Clock className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                </div>
                <Badge variant="secondary" className="text-sm">
                  {data.summary.medium_priority} medium
                </Badge>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.summary.medium_priority}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Medium priority</p>
            </CardContent>
          </Card>

          <Card className="border-green-200/50 bg-gradient-to-br from-green-50 to-green-100 dark:border-green-700/50 dark:from-green-900/20 dark:to-green-800/20">
            <CardContent className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="rounded-lg bg-green-500/20 p-2">
                  <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <Badge variant="outline" className="text-sm">
                  {data.summary.low_priority} low
                </Badge>
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.summary.low_priority}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Low priority</p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6 bg-white/80 backdrop-blur-xl dark:bg-gray-900/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Weekly summary signals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{data.weekly_summary.changes_this_week}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Commits (7d)</div>
              </div>
              <div className="rounded-lg border p-4 text-center">
                <div className="text-2xl font-bold text-red-600">{data.weekly_summary.modules_at_risk.length}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Modules at risk</div>
              </div>
              <div className="rounded-lg border p-4 text-center">
                <div className="text-2xl font-bold text-green-600">
                  {data.weekly_summary.sprint_delayed ? "At risk" : "On track"}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Sprint timing</div>
              </div>
              <div className="rounded-lg border p-4 text-center">
                <div className="line-clamp-2 text-lg font-bold text-purple-600">{data.weekly_summary.most_active_developer}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Most active (7d)</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {data.insights.map((insight) => (
            <Card key={`${insight.type}-${insight.id}`} className="bg-white/80 backdrop-blur-xl dark:bg-gray-900/80">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/20">{getTypeIcon(insight.type)}</div>
                    <div>
                      <CardTitle className="text-lg">{insight.title}</CardTitle>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge className={getPriorityColor(insight.priority)}>{insight.priority} priority</Badge>
                        <span className={`text-sm font-medium ${getConfidenceColor(insight.confidence)}`}>
                          {insight.confidence}% confidence
                        </span>
                        {insight.actionable && (
                          <Badge variant="outline" className="text-xs">
                            <Zap className="mr-1 h-3 w-3" />
                            Actionable
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-xs text-gray-500">{new Date(insight.timestamp).toLocaleString()}</div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-gray-700 dark:text-gray-300">{insight.description}</p>

                <div className="mt-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                  {insight.type === "weekly_summary" && (
                    <div className="grid grid-cols-2 gap-4 text-center md:grid-cols-4">
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.commits ?? "—")}</div>
                        <div className="text-xs text-gray-500">Commits</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.modules_changed ?? "—")}</div>
                        <div className="text-xs text-gray-500">Modules</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.contributors ?? "—")}</div>
                        <div className="text-xs text-gray-500">Contributors</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.frontend_changes ?? "—")}%</div>
                        <div className="text-xs text-gray-500">Frontend share</div>
                      </div>
                    </div>
                  )}

                  {insight.type === "risk_analysis" && (
                    <div className="space-y-2">
                      <p className="font-medium text-red-600">At-risk areas</p>
                      <div className="flex flex-wrap gap-2">
                        {(insight.data.at_risk_modules as string[] | undefined)?.map((module, index) => (
                          <Badge key={index} variant="destructive">
                            {module}
                          </Badge>
                        ))}
                      </div>
                      <p className="mt-2 font-medium text-yellow-600">Risk factors</p>
                      <ul className="list-inside list-disc text-sm text-gray-600 dark:text-gray-400">
                        {(insight.data.risk_factors as string[] | undefined)?.map((factor, index) => (
                          <li key={index}>{factor}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {insight.type === "sprint_prediction" && (
                    <div className="grid grid-cols-2 gap-4 text-center md:grid-cols-4">
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.completion_percentage ?? "—")}%</div>
                        <div className="text-xs text-gray-500">Complete</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.days_remaining ?? "—")}</div>
                        <div className="text-xs text-gray-500">Days left</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">
                          {String(insight.data.tasks_completed ?? 0)}/
                          {(Number(insight.data.tasks_completed) || 0) + (Number(insight.data.tasks_remaining) || 0)}
                        </div>
                        <div className="text-xs text-gray-500">Tasks</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-green-600">{String(insight.data.predicted_completion ?? "—")}</div>
                        <div className="text-xs text-gray-500">Outlook</div>
                      </div>
                    </div>
                  )}

                  {insight.type === "workload_balance" && (
                    <div className="space-y-2 text-sm">
                      <p className="font-medium text-orange-600">Workload</p>
                      <p className="text-muted-foreground">
                        Team average (assigned): {String(insight.data.team_average_tasks ?? "—")} tasks · Unassigned:{" "}
                        {String(insight.data.unassigned_tasks ?? 0)}
                      </p>
                      {insight.data.distribution && typeof insight.data.distribution === "object" && (
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(insight.data.distribution as Record<string, number>).map(([name, n]) => (
                            <Badge key={name} variant="secondary">
                              {name}: {n}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <p className="text-red-600">Overloaded: {(insight.data.overloaded_members as string[] | undefined)?.join(", ") || "—"}</p>
                      <p className="text-green-600">Underloaded: {(insight.data.underloaded_members as string[] | undefined)?.join(", ") || "—"}</p>
                    </div>
                  )}

                  {insight.type === "priority_suggestions" && (
                    <div className="space-y-2">
                      <p className="font-medium text-purple-600">Suggested priorities</p>
                      <div className="space-y-1">
                        {(insight.data.suggested_priorities as string[] | undefined)?.map((priority, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <Target className="h-4 w-4 text-purple-500" />
                            <span className="text-sm">{priority}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {insight.type === "code_health" && (
                    <div className="grid grid-cols-2 gap-4 text-center md:grid-cols-4">
                      <div>
                        <div className="text-lg font-bold text-green-600">{String(insight.data.health_score ?? "—")}/100</div>
                        <div className="text-xs text-gray-500">Health</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-yellow-600">{String(insight.data.test_coverage ?? "—")}%</div>
                        <div className="text-xs text-gray-500">Test coverage (est.)</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{String(insight.data.code_duplication ?? "—")}%</div>
                        <div className="text-xs text-gray-500">Duplication (est.)</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-green-600">{String(insight.data.technical_debt ?? "—")}</div>
                        <div className="text-xs text-gray-500">Tech debt</div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
          <TrendingUp className="h-3.5 w-3.5" />
          Signals blend database tasks/sprints with optional GitHub commit/file data for this project.
        </div>
      </div>
    </div>
  );
};

export default AIInsights;
