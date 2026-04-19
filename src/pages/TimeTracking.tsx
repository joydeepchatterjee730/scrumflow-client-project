/**
 * Time tracking — timers and logs from `/api/time-tracking`.
 */
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Timer, Clock, Play, Square, Activity, FolderKanban } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/loading-skeleton";
import {
  fetchProjectTasks,
  fetchActiveTimers,
  fetchUserTimeLogs,
  fetchUserTotalTime,
  startTaskTimer,
  stopTaskTimer,
  type Paginated,
  type TaskApi,
  type TimerApi,
  type TimeLogApi,
} from "@/lib/api";
import { useActiveProject } from "@/contexts/ActiveProjectContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function formatSeconds(total: number): string {
  if (total < 0) total = 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

async function parseApiError(res: Response): Promise<string> {
  const body = await res.json().catch(() => ({}));
  if (typeof body?.detail === "string") return body.detail;
  return res.statusText || "Request failed";
}

export default function TimeTracking() {
  const { selectedProjectId, projects, isLoading: projectsLoading } = useActiveProject();
  const qc = useQueryClient();
  const [tick, setTick] = useState(0);

  const tasksQuery = useQuery({
    queryKey: ["tasks", selectedProjectId],
    queryFn: async () => {
      const res = await fetchProjectTasks(selectedProjectId!, 1, 80);
      if (!res.ok) throw new Error(await parseApiError(res));
      return res.json() as Paginated<TaskApi>;
    },
    enabled: selectedProjectId != null,
  });

  const activeQuery = useQuery({
    queryKey: ["time-tracking", "active"],
    queryFn: async () => {
      const res = await fetchActiveTimers();
      if (!res.ok) throw new Error(await parseApiError(res));
      return res.json() as TimerApi[];
    },
    refetchInterval: 20_000,
  });

  const logsQuery = useQuery({
    queryKey: ["time-tracking", "logs"],
    queryFn: async () => {
      const res = await fetchUserTimeLogs(60);
      if (!res.ok) throw new Error(await parseApiError(res));
      return res.json() as TimeLogApi[];
    },
    refetchInterval: 45_000,
  });

  const total7Query = useQuery({
    queryKey: ["time-tracking", "user-total", 7],
    queryFn: async () => {
      const res = await fetchUserTotalTime(7);
      if (!res.ok) throw new Error(await parseApiError(res));
      return res.json() as { formatted_duration: string; total_seconds: number; days: number };
    },
  });

  const activeTimers = activeQuery.data ?? [];
  useEffect(() => {
    if (!activeTimers.length) return;
    const id = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeTimers.length]);

  const invalidateTt = () => {
    void qc.invalidateQueries({ queryKey: ["time-tracking"] });
    void qc.invalidateQueries({ queryKey: ["tasks", selectedProjectId] });
  };

  const startMut = useMutation({
    mutationFn: async (taskId: number) => {
      const res = await startTaskTimer(taskId);
      if (!res.ok) throw new Error(await parseApiError(res));
    },
    onSuccess: invalidateTt,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not start timer"),
  });

  const stopMut = useMutation({
    mutationFn: async (taskId: number) => {
      const res = await stopTaskTimer(taskId);
      if (!res.ok) throw new Error(await parseApiError(res));
    },
    onSuccess: invalidateTt,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not stop timer"),
  });

  const taskById = useMemo(() => {
    const m = new Map<number, TaskApi>();
    for (const t of tasksQuery.data?.items ?? []) m.set(t.id, t);
    return m;
  }, [tasksQuery.data?.items]);

  const busy = startMut.isPending || stopMut.isPending;

  if (projectsLoading && !projects.length) {
    return (
      <div className="container max-w-5xl space-y-4 py-8">
        <Skeleton className="h-12 w-full max-w-md rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  if (!selectedProjectId || !projects.length) {
    return (
      <div className="container flex min-h-[40vh] max-w-lg flex-col items-center justify-center gap-3 py-16 text-center">
        <FolderKanban className="h-12 w-12 text-muted-foreground" />
        <h1 className="text-xl font-semibold">No project selected</h1>
        <p className="text-sm text-muted-foreground">Create a project in the API, then pick it in the header to track time on tasks.</p>
      </div>
    );
  }

  return (
    <div className="container max-w-5xl space-y-8 py-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 text-primary">
            <Timer className="h-6 w-6" />
            <span className="text-sm font-semibold uppercase tracking-wide">Productivity</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Time tracking</h1>
          <p className="text-muted-foreground">
            Start and stop timers per task. Totals respect your project membership on the backend.
          </p>
        </div>
        {total7Query.data && (
          <Card className="border-primary/20 bg-primary/5 sm:min-w-[200px]">
            <CardContent className="flex items-center gap-3 p-4">
              <Activity className="h-8 w-8 text-primary" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">Last 7 days</p>
                <p className="text-lg font-semibold">{total7Query.data.formatted_duration}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" />
              Active timers
            </CardTitle>
            <CardDescription>Running clocks for your user (updates every ~20s + live seconds).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeQuery.isLoading && <Skeleton className="h-16 rounded-xl" />}
            {activeQuery.isError && (
              <p className="text-sm text-destructive">{(activeQuery.error as Error).message}</p>
            )}
            {!activeQuery.isLoading && activeTimers.length === 0 && (
              <p className="text-sm text-muted-foreground">No active timer — start one from a task below.</p>
            )}
            {activeTimers.map((t) => {
              const start = new Date(t.start_time).getTime();
              const elapsedSec = Math.floor((Date.now() - start) / 1000);
              void tick;
              return (
                <div
                  key={t.time_log_id}
                  className="flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">
                      Task #{t.task_id}
                      {taskById.get(t.task_id)?.title ? ` · ${taskById.get(t.task_id)!.title}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Started {formatDistanceToNow(new Date(t.start_time), { addSuffix: true })}
                    </p>
                    <p className="mt-1 font-mono text-lg text-primary">{formatSeconds(elapsedSec)}</p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="rounded-xl"
                    disabled={busy}
                    onClick={() => stopMut.mutate(t.task_id)}
                  >
                    <Square className="mr-2 h-4 w-4" />
                    Stop
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">Tasks in current project</CardTitle>
            <CardDescription>Only tasks you can access in the selected header project.</CardDescription>
          </CardHeader>
          <CardContent>
            {tasksQuery.isLoading && <Skeleton className="h-40 rounded-xl" />}
            {tasksQuery.isError && (
              <p className="text-sm text-destructive">{(tasksQuery.error as Error).message}</p>
            )}
            <ul className="max-h-[min(60vh,28rem)] space-y-2 overflow-y-auto pr-1">
              {(tasksQuery.data?.items ?? []).map((task) => {
                const running = activeTimers.some((a) => a.task_id === task.id);
                return (
                  <li
                    key={task.id}
                    className={cn(
                      "flex flex-col gap-2 rounded-xl border border-border/60 bg-card/50 p-3 sm:flex-row sm:items-center sm:justify-between",
                      running && "border-primary/40 bg-primary/5",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{task.title}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {task.status}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {task.priority}
                        </Badge>
                        {running && (
                          <Badge className="text-[10px]">
                            <Timer className="mr-1 h-3 w-3" />
                            Running
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {running ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          disabled={busy}
                          onClick={() => stopMut.mutate(task.id)}
                        >
                          <Square className="mr-2 h-4 w-4" />
                          Stop
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          className="rounded-xl"
                          disabled={busy}
                          onClick={() => startMut.mutate(task.id)}
                        >
                          <Play className="mr-2 h-4 w-4" />
                          Start
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {(tasksQuery.data?.items.length ?? 0) === 0 && !tasksQuery.isLoading && (
              <p className="text-sm text-muted-foreground">No tasks in this project yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Recent time logs</CardTitle>
          <CardDescription>Your latest recorded segments (newest activity may take a moment to appear).</CardDescription>
        </CardHeader>
        <CardContent>
          {logsQuery.isLoading && <Skeleton className="h-32 rounded-xl" />}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Task</th>
                  <th className="pb-2 pr-4 font-medium">Start</th>
                  <th className="pb-2 pr-4 font-medium">End</th>
                  <th className="pb-2 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody>
                {(logsQuery.data ?? []).slice(0, 25).map((log) => (
                  <tr key={log.id} className="border-b border-border/50">
                    <td className="py-2 pr-4 font-mono text-xs">#{log.task_id}</td>
                    <td className="py-2 pr-4 text-xs text-muted-foreground">
                      {new Date(log.start_time).toLocaleString()}
                    </td>
                    <td className="py-2 pr-4 text-xs text-muted-foreground">
                      {log.end_time ? new Date(log.end_time).toLocaleString() : "—"}
                    </td>
                    <td className="py-2 font-mono text-xs">{formatSeconds(log.duration_seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(logsQuery.data?.length ?? 0) === 0 && !logsQuery.isLoading && (
            <p className="text-sm text-muted-foreground">No logs yet — stop a timer to record a segment.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
