import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { GripVertical, Plus, Filter, ListTodo } from "lucide-react";
import { useActiveProject } from "@/contexts/ActiveProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateTaskDialog } from "@/components/dialogs/CreateTaskDialog";
import {
  fetchProjectSprints,
  fetchProjectTasks,
  type Paginated,
  type SprintApi,
  type TaskApi,
} from "@/lib/api";
import { Skeleton } from "@/components/ui/loading-skeleton";

const priorityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const priorityStyles: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  high: "bg-warning/10 text-warning border-warning/20",
  medium: "bg-info/10 text-info border-info/20",
  low: "bg-muted text-muted-foreground border-border",
};

function sortByPriority(a: TaskApi, b: TaskApi): number {
  const pa = priorityOrder[a.priority] ?? 99;
  const pb = priorityOrder[b.priority] ?? 99;
  return pa - pb;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatStatus(status: string): string {
  return status.replace(/_/g, " ");
}

export default function Backlog() {
  const { selectedProjectId, selectedProject, isLoading: projectLoading, error: projectError } =
    useActiveProject();
  const [showCreate, setShowCreate] = useState(false);

  const { data: tasks = [], isLoading: tasksLoading, error: tasksError } = useQuery({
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

  const activeSprint = sprints.find((s) => s.status === "active");
  const sprintItems = activeSprint
    ? tasks.filter((t) => t.sprint_id === activeSprint.id).sort(sortByPriority)
    : [];
  const backlogItems = tasks.filter((t) => t.sprint_id == null).sort(sortByPriority);
  const otherSprintTasks = tasks
    .filter(
      (t) =>
        t.sprint_id != null &&
        (!activeSprint || t.sprint_id !== activeSprint.id),
    )
    .sort(sortByPriority);

  const members = selectedProject?.members ?? [];

  if (projectLoading || (selectedProjectId != null && (tasksLoading || sprintsLoading))) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <Skeleton className="h-48 w-full rounded-lg" variant="card" />
      </div>
    );
  }

  if (projectError) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <p className="text-sm text-destructive">{projectError.message}</p>
      </div>
    );
  }

  if (!selectedProjectId) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <p className="text-muted-foreground text-sm">Select a project in the header to view the backlog.</p>
      </div>
    );
  }

  if (tasksError) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <p className="text-sm text-destructive">{(tasksError as Error).message}</p>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <EmptyState
          icon={ListTodo}
          title="Backlog is empty"
          description="Create user stories and tasks to build your product backlog."
          actionLabel="Create Story"
          onAction={() => setShowCreate(true)}
        />
        <CreateTaskDialog
          open={showCreate}
          onOpenChange={setShowCreate}
          projectId={selectedProjectId}
          members={members}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <div className="flex gap-2">
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium hover:bg-muted transition-colors"
          >
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" /> New Story
          </button>
        </div>
      </div>

      {sprintItems.length > 0 && activeSprint && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold">{activeSprint.name}</h2>
            <Badge variant="secondary" className="text-xs font-mono">
              {sprintItems.length} items
            </Badge>
            <Badge className="text-xs ml-1">Active</Badge>
          </div>
          <div className="space-y-1.5">
            {sprintItems.map((task) => (
              <BacklogRow key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}

      {backlogItems.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold">Product Backlog</h2>
            <Badge variant="secondary" className="text-xs font-mono">
              {backlogItems.length} items
            </Badge>
          </div>
          <div className="space-y-1.5">
            {backlogItems.map((task) => (
              <BacklogRow key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}

      {otherSprintTasks.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold">Other sprints</h2>
            <Badge variant="secondary" className="text-xs font-mono">
              {otherSprintTasks.length} items
            </Badge>
          </div>
          <div className="space-y-1.5">
            {otherSprintTasks.map((task) => (
              <BacklogRow key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}

      <CreateTaskDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        projectId={selectedProjectId}
        members={members}
      />
    </div>
  );
}

function BacklogRow({ task }: { task: TaskApi }) {
  const assigneeName = task.assignee?.full_name;
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="p-3 flex items-center gap-3">
        <GripVertical className="w-4 h-4 text-muted-foreground shrink-0 cursor-grab" />
        <p className="text-sm font-medium flex-1 truncate">{task.title}</p>
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] capitalize shrink-0",
            priorityStyles[task.priority] ?? priorityStyles.medium,
          )}
        >
          {task.priority}
        </Badge>
        <Badge variant="secondary" className="text-[10px] capitalize shrink-0">
          {formatStatus(task.status)}
        </Badge>
        {assigneeName ? (
          <Avatar className="w-6 h-6 shrink-0">
            <AvatarFallback className="text-[9px] bg-secondary text-secondary-foreground font-semibold">
              {initials(assigneeName)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="w-6 h-6 rounded-full border border-dashed border-muted-foreground/40 shrink-0" />
        )}
      </CardContent>
    </Card>
  );
}
