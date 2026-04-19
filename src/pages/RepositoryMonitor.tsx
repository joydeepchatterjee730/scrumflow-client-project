/**
 * Repository Monitor — live-pack from backend (GitHub or mock) + optional sync-to-DB.
 */
import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  GitBranch,
  Activity,
  Clock,
  CheckCircle,
  RefreshCw,
  CloudUpload,
} from "lucide-react";
import { Skeleton } from "@/components/ui/loading-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { fetchLivePack, triggerGithubSync, type LivePackSource } from "@/lib/api";
import { useActiveProject } from "@/contexts/ActiveProjectContext";
import { toast } from "sonner";

const POLL_MS = 30_000;

interface TimelineItem {
  kind: string;
  id?: string;
  title?: string;
  author: string;
  timestamp?: string;
  branch?: string | null;
}

interface LivePack {
  source: LivePackSource;
  generated_at: string;
  webhook_url?: string | null;
  repository?: { full_name?: string; name?: string; default_branch?: string; description?: string };
  branches?: { name?: string }[];
  commits?: unknown[];
  pull_requests?: unknown[];
  activity_timeline?: TimelineItem[];
  last_sync_at?: string | null;
  connection?: { success?: boolean; configured?: boolean; message?: string };
  file_changes_summary?: Array<{
    path: string;
    additions: number;
    deletions: number;
    commits_touched?: number;
    last_status?: string;
  }>;
}

interface RepositoryActivity {
  id: string;
  type: "commit" | "push" | "pull_request" | "merge" | "issue" | "release";
  description: string;
  author: string;
  timestamp: string;
  branch?: string;
  status?: "success" | "pending" | "failed";
}

interface RepositoryStatus {
  status: "active" | "syncing" | "error";
  lastSync: string;
  totalCommits: number;
  activeBranches: number;
  openPullRequests: number;
  health: "good" | "warning" | "critical";
}

function mapPackToStatus(pack: LivePack): RepositoryStatus {
  const conn = pack.connection;
  const githubOk = pack.source === "github" && conn?.success !== false && conn?.configured !== false;
  const health: RepositoryStatus["health"] =
    pack.source === "mock" ? "good" : githubOk ? "good" : "warning";
  const last = pack.last_sync_at || pack.generated_at;
  return {
    status: "active",
    lastSync: last,
    totalCommits: Array.isArray(pack.commits) ? pack.commits.length : 0,
    activeBranches: Array.isArray(pack.branches) ? pack.branches.length : 0,
    openPullRequests: Array.isArray(pack.pull_requests) ? pack.pull_requests.length : 0,
    health,
  };
}

function mapTimelineToActivities(pack: LivePack): RepositoryActivity[] {
  const tl = pack.activity_timeline;
  if (!tl?.length) return [];
  return tl.map((t, idx) => ({
    id: `${t.kind}-${t.id ?? idx}`,
    type: t.kind === "pull_request" ? "pull_request" : "commit",
    description: (t.title || "").trim() || "(no description)",
    author: t.author || "unknown",
    timestamp: t.timestamp || pack.generated_at,
    branch: t.branch ?? undefined,
    status: t.kind === "pull_request" ? "pending" : "success",
  }));
}

const RepositoryMonitor: React.FC = () => {
  const { selectedProjectId } = useActiveProject();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pack, setPack] = useState<LivePack | null>(null);
  const [activities, setActivities] = useState<RepositoryActivity[]>([]);
  const [repoStatus, setRepoStatus] = useState<RepositoryStatus | null>(null);
  const [syncing, setSyncing] = useState(false);

  const loadPack = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchLivePack();
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || res.statusText || "Request failed");
      }
      const data = (await res.json()) as LivePack;
      setPack(data);
      setRepoStatus(mapPackToStatus(data));
      setActivities(mapTimelineToActivities(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch repository data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await loadPack();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [loadPack]);

  useEffect(() => {
    const id = window.setInterval(() => {
      loadPack();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [loadPack]);

  const handleRefresh = () => {
    setLoading(true);
    void loadPack();
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await triggerGithubSync(selectedProjectId ?? undefined);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((body as { detail?: string }).detail || res.statusText);
      }
      if ((body as { source?: string }).source === "mock") {
        toast.message("GitHub not configured", {
          description: "Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in backend/.env to enable sync.",
        });
      } else {
        toast.success("Sync complete", {
          description: `Commits: ${(body as { commits_processed?: number }).commits_processed ?? 0}, files: ${(body as { files_processed?: number }).files_processed ?? 0}`,
        });
      }
      await loadPack();
    } catch (e) {
      toast.error("Sync failed", {
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSyncing(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "commit":
        return <GitBranch className="h-4 w-4 text-green-600" />;
      case "push":
        return <Activity className="h-4 w-4 text-blue-600" />;
      case "pull_request":
        return <GitBranch className="h-4 w-4 text-orange-600" />;
      case "merge":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200";
      case "syncing":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200";
      case "error":
        return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    }
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case "good":
        return "text-green-600";
      case "warning":
        return "text-yellow-600";
      case "critical":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  if (loading && !pack) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          title="Repository Monitor Error"
          description={error}
          onRetry={handleRefresh}
        />
      </div>
    );
  }

  const repoLabel = pack?.repository?.full_name || pack?.repository?.name || "Repository";
  const source = pack?.source ?? "mock";

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Repository Monitor</h1>
              <Badge variant={source === "github" ? "default" : "secondary"}>
                {source === "github" ? "Live GitHub" : "Demo data"}
              </Badge>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              {repoLabel} — activity refreshes every {POLL_MS / 1000}s. Sync writes recent commits to the ScrumFlow database (needs{" "}
              <code className="text-xs bg-muted px-1 rounded">GITHUB_*</code> env).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleSyncNow} disabled={syncing} size="sm">
              <CloudUpload className="h-4 w-4 mr-2" />
              {syncing ? "Syncing…" : "Sync now"}
            </Button>
            <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {repoStatus && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-green-900 dark:text-green-100">Status</CardTitle>
                <CheckCircle className={`h-4 w-4 ${getHealthColor(repoStatus.health)}`} />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold text-green-900 dark:text-green-100 capitalize">{repoStatus.status}</div>
                <p className="text-xs text-green-600 dark:text-green-400">Connection health</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">Last sync</CardTitle>
                <Clock className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold text-blue-900 dark:text-blue-100">
                  {repoStatus.lastSync ? new Date(repoStatus.lastSync).toLocaleString() : "—"}
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400">DB or pack time</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-purple-900 dark:text-purple-100">Commits (loaded)</CardTitle>
                <GitBranch className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold text-purple-900 dark:text-purple-100">{repoStatus.totalCommits.toLocaleString()}</div>
                <p className="text-xs text-purple-600 dark:text-purple-400">In this view</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-orange-900 dark:text-orange-100">Branches</CardTitle>
                <GitBranch className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold text-orange-900 dark:text-orange-100">{repoStatus.activeBranches}</div>
                <p className="text-xs text-orange-600 dark:text-orange-400">From API</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 border-cyan-200 dark:border-cyan-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-cyan-900 dark:text-cyan-100">Open PRs</CardTitle>
                <GitBranch className="h-4 w-4 text-cyan-600" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold text-cyan-900 dark:text-cyan-100">{repoStatus.openPullRequests}</div>
                <p className="text-xs text-cyan-600 dark:text-cyan-400">Open state</p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {pack?.file_changes_summary && pack.file_changes_summary.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">File churn (rollup)</h2>
          <Card>
            <CardContent className="p-4">
              <ul className="space-y-2 text-sm">
                {pack.file_changes_summary.slice(0, 8).map((f) => (
                  <li key={f.path} className="flex justify-between gap-4 border-b border-border/50 pb-2 last:border-0">
                    <span className="font-mono text-xs truncate" title={f.path}>
                      {f.path}
                    </span>
                    <span className="text-muted-foreground shrink-0">
                      +{f.additions} / −{f.deletions}
                      {f.last_status ? ` · ${f.last_status}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent activity</h2>

        {activities.length === 0 ? (
          <EmptyState
            title="No activity yet"
            description="Commits and pull requests will show here after the API returns a timeline."
            icon={<Activity className="h-12 w-12 text-gray-400" />}
          />
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <Card key={activity.id} className="hover:shadow-lg transition-shadow duration-200">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className={`p-3 rounded-lg ${getStatusColor(activity.status === "pending" ? "syncing" : "active")}`}>
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2 gap-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
                          {activity.type.replace("_", " ")}
                        </h3>
                        <Badge variant={activity.status === "failed" ? "destructive" : "secondary"}>
                          {activity.status || "success"}
                        </Badge>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-2 break-words">{activity.description}</p>
                      <div className="flex items-center justify-between text-sm flex-wrap gap-2">
                        <div className="flex items-center space-x-2">
                          <span className="text-gray-500 dark:text-gray-500">{activity.author}</span>
                          {activity.branch && (
                            <Badge variant="outline" className="text-xs">
                              {activity.branch}
                            </Badge>
                          )}
                        </div>
                        <span className="text-gray-500 dark:text-gray-500">
                          {activity.timestamp ? new Date(activity.timestamp).toLocaleString() : "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RepositoryMonitor;
