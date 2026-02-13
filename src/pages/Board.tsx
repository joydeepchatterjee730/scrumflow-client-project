import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { type Task, type TaskStatus } from "@/data/mock-data";
import { GripVertical, Plus, KanbanSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProject } from "@/contexts/ProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateTaskDialog } from "@/components/dialogs/CreateTaskDialog";

const columns: { id: TaskStatus; label: string; color: string }[] = [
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

export default function Board() {
  const { tasks, sprints, teamMembers, updateTaskStatus, addTask } = useProject();
  const [draggedTask, setDraggedTask] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const activeSprint = sprints.find((s) => s.status === "active");
  const boardTasks = activeSprint
    ? tasks.filter((t) => t.sprintId === activeSprint.id)
    : tasks;

  const handleDragStart = (taskId: string) => setDraggedTask(taskId);
  const handleDrop = (status: TaskStatus) => {
    if (!draggedTask) return;
    updateTaskStatus(draggedTask, status);
    setDraggedTask(null);
  };

  if (boardTasks.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Board</h1>
        <EmptyState
          icon={KanbanSquare}
          title="No tasks yet"
          description={activeSprint ? "Add tasks to your active sprint to see them here." : "Create a sprint and add tasks to get started."}
          actionLabel="Create Task"
          onAction={() => setShowCreate(true)}
        />
        <CreateTaskDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addTask} teamMembers={teamMembers} sprintId={activeSprint?.id} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Board</h1>
          {activeSprint && <p className="text-muted-foreground text-sm mt-1">{activeSprint.name}</p>}
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {columns.map((col) => {
          const colTasks = boardTasks.filter((t) => t.status === col.id);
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
                <Badge variant="secondary" className="text-xs font-mono ml-auto">{colTasks.length}</Badge>
              </div>
              <div className="space-y-2">
                {colTasks.map((task) => (
                  <Card
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task.id)}
                    className={cn("cursor-grab active:cursor-grabbing transition-all hover:shadow-md", draggedTask === task.id && "opacity-50")}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <GripVertical className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{task.title}</p>
                          {task.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>}
                          <div className="flex items-center gap-2 mt-3">
                            <Badge variant="outline" className={cn("text-[10px] capitalize", priorityStyles[task.priority])}>{task.priority}</Badge>
                            <span className="text-[10px] font-mono text-muted-foreground">{task.storyPoints} pts</span>
                            {task.assignee && (
                              <Avatar className="w-5 h-5 ml-auto">
                                <AvatarFallback className="text-[8px] bg-secondary text-secondary-foreground font-semibold">{task.assignee.avatar}</AvatarFallback>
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

      <CreateTaskDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addTask} teamMembers={teamMembers} sprintId={activeSprint?.id} />
    </div>
  );
}
