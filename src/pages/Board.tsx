import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { GripVertical, Plus, KanbanSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveProject } from "@/contexts/ActiveProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateTaskDialog } from "@/components/dialogs/CreateTaskDialog";
import {
  fetchProjectSprints,
  fetchProjectTasks,
  updateTask,
  type Paginated,
  type SprintApi,
  type TaskApi,
} from "@/lib/api";
import { Skeleton } from "@/components/ui/loading-skeleton";

type BoardColumnId = "todo" | "in_progress" | "completed";

const columns: { id: BoardColumnId; label: string; color: string }[] = [
  { id: "todo", label: "To Do", color: "bg-muted-foreground" },
  { id: "in_progress", label: "In Progress", color: "bg-warning" },
  { id: "completed", label: "Completed", color: "bg-success" },
];

const priorityStyles: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  high: "bg-warning/10 text-warning border-warning/20",
  medium: "bg-info/10 text-info border-info/20",
  low: "bg-muted text-muted-foreground border-border",
};

function boardColumnForTask(task: TaskApi): BoardColumnId {
  if (task.status === "done") return "completed";
  if (task.status === "blocked" || task.status === "in_progress") return "in_progress";
  return "todo";
}

function apiStatusForColumn(column: BoardColumnId): string {
  if (column === "completed") return "done";
  return column;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Board() {
  const { selectedProjectId, selectedProject, isLoading: projectLoading, error: projectError } =
    useActiveProject();
  const queryClient = useQueryClient();
  const [draggedTask, setDraggedTask] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const {
    data: tasks = [],
    isLoading: tasksLoading,
    error: tasksError,
    refetch: refetchTasks,
  } = useQuery({
    queryKey: ["tasks", "project", selectedProjectId],
    enabled: selectedProjectId != null,
    queryFn: async () => {
      const res = await fetchProjectTasks(selectedProjectId!, 1, 500);
      const body = await res.json();
      if (!res.ok) {
        const detail =
          typeof (body as { detail?: string })?.detail === "string"
            ? (body as { detail: string }).detail
            : "Failed to load tasks";
        throw new Error(detail);
      }
      return (body as Paginated<TaskApi>).items;
    },
  });

  const { data: sprints = [], isLoading: sprintsLoading } = useQuery({
    queryKey: ["sprints", "project", selectedProjectId],
    enabled: selectedProjectId != null,
    queryFn: async () => {
      const res = await fetchProjectSprints(selectedProjectId!);
      const body = await res.json().catch(() => []);
      if (!res.ok) {
        throw new Error(typeof body?.detail === "string" ? body.detail : "Failed to load sprints");
      }
      return body as SprintApi[];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: number; status: string }) => {
      const res = await updateTask(taskId, { status });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = typeof body?.detail === "string" ? body.detail : "Could not update task";
        throw new Error(detail);
      }
    },
    onSuccess: () => {
      if (selectedProjectId != null) {
        void queryClient.invalidateQueries({ queryKey: ["tasks", "project", selectedProjectId] });
      }
    },
  });

  const activeSprint = sprints.find((s) => s.status === "active");
  const boardTasks = activeSprint
    ? tasks.filter((t) => t.sprint_id === activeSprint.id)
    : tasks;

  const handleDragStart = (taskId: number) => setDraggedTask(taskId);
  const handleDrop = (column: BoardColumnId) => {
    if (draggedTask == null) return;
    const nextStatus = apiStatusForColumn(column);
    const task = tasks.find((t) => t.id === draggedTask);
    if (task && task.status === nextStatus) {
      setDraggedTask(null);
      return;
    }
    updateStatusMutation.mutate({ taskId: draggedTask, status: nextStatus });
    setDraggedTask(null);
  };

  const members = selectedProject?.members ?? [];

  if (projectLoading || (selectedProjectId != null && (tasksLoading || sprintsLoading))) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <Skeleton className="h-48 w-full rounded-lg" variant="card" />
      </div>
    );
  }

  if (projectError) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <p className="text-sm text-destructive">{projectError.message}</p>
      </div>
    );
  }

  if (!selectedProjectId) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <p className="text-muted-foreground text-sm">Select a project in the header to view the board.</p>
      </div>
    );
  }

  if (tasksError) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <p className="text-sm text-destructive">{(tasksError as Error).message}</p>
        <button
          type="button"
          onClick={() => void refetchTasks()}
          className="text-sm underline text-primary"
        >
          Retry
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <EmptyState
          icon={KanbanSquare}
          title="No tasks yet"
          description={
            activeSprint
              ? "Add tasks to your active sprint to see them here."
              : "Create tasks for this project to get started."
          }
          actionLabel="Create Task"
          onAction={() => setShowCreate(true)}
        />
        <CreateTaskDialog
          open={showCreate}
          onOpenChange={setShowCreate}
          projectId={selectedProjectId}
          members={members}
          defaultSprintId={activeSprint?.id ?? null}
        />
      </div>
    );
  }

  if (boardTasks.length === 0 && activeSprint) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <EmptyState
          icon={KanbanSquare}
          title="No tasks in this sprint"
          description="Assign backlog items to the active sprint or create new tasks for this sprint."
          actionLabel="Create Task"
          onAction={() => setShowCreate(true)}
        />
        <CreateTaskDialog
          open={showCreate}
          onOpenChange={setShowCreate}
          projectId={selectedProjectId}
          members={members}
          defaultSprintId={activeSprint.id}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Board</h1>
          {activeSprint && (
            <p className="text-muted-foreground text-sm mt-1">{activeSprint.name}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      {updateStatusMutation.isError && (
        <p className="text-sm text-destructive">{(updateStatusMutation.error as Error).message}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {columns.map((col) => {
          const colTasks = boardTasks.filter((t) => boardColumnForTask(t) === col.id);
          return (
            <div
              key={col.id}
              className="kanban-column"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(col.id)}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className={cn("w-2.5 h-2.5 rounded-full", col.color)} />
                <h3 className="text-sm font-semibold">{col.label}</h3>
                <Badge variant="secondary" className="text-xs font-mono ml-auto">
                  {colTasks.length}
                </Badge>
              </div>
              <div className="space-y-2">
                {colTasks.map((task) => (
                  <Card
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task.id)}
                    className={cn(
                      "cursor-grab active:cursor-grabbing transition-all hover:shadow-md",
                      draggedTask === task.id && "opacity-50",
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <GripVertical className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{task.title}</p>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-3 flex-wrap">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] capitalize",
                                priorityStyles[task.priority] ?? priorityStyles.medium,
                              )}
                            >
                              {task.priority}
                            </Badge>
                            {task.status === "blocked" && (
                              <Badge variant="destructive" className="text-[10px]">
                                Blocked
                              </Badge>
                            )}
                            {task.assignee && (
                              <Avatar className="w-5 h-5 ml-auto">
                                <AvatarFallback className="text-[8px] bg-secondary text-secondary-foreground font-semibold">
                                  {initials(task.assignee.full_name)}
                                </AvatarFallback>
                              </Avatar>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <CreateTaskDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        projectId={selectedProjectId}
        members={members}
        defaultSprintId={activeSprint?.id ?? null}
      />
    </div>
  );
}
