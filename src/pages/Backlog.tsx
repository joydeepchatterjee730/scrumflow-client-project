import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { GripVertical, Plus, Filter, ListTodo } from "lucide-react";
import { useProject } from "@/contexts/ProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateTaskDialog } from "@/components/dialogs/CreateTaskDialog";
import { type Task } from "@/data/mock-data";

const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
const priorityStyles: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  high: "bg-warning/10 text-warning border-warning/20",
  medium: "bg-info/10 text-info border-info/20",
  low: "bg-muted text-muted-foreground border-border",
};

export default function Backlog() {
  const { tasks, sprints, teamMembers, addTask } = useProject();
  const [showCreate, setShowCreate] = useState(false);

  const activeSprint = sprints.find((s) => s.status === "active");
  const sprintItems = activeSprint
    ? tasks.filter((t) => t.sprintId === activeSprint.id).sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    : [];
  const backlogItems = tasks
    .filter((t) => !t.sprintId)
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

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
        <CreateTaskDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addTask} teamMembers={teamMembers} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Backlog</h1>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
            <Plus className="w-4 h-4" /> New Story
          </button>
        </div>
      </div>

      {sprintItems.length > 0 && activeSprint && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold">{activeSprint.name}</h2>
            <Badge variant="secondary" className="text-xs font-mono">{sprintItems.length} items</Badge>
            <Badge className="text-xs ml-1">Active</Badge>
          </div>
          <div className="space-y-1.5">
            {sprintItems.map((task) => <BacklogRow key={task.id} task={task} />)}
          </div>
        </div>
      )}

      {backlogItems.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold">Product Backlog</h2>
            <Badge variant="secondary" className="text-xs font-mono">{backlogItems.length} items</Badge>
          </div>
          <div className="space-y-1.5">
            {backlogItems.map((task) => <BacklogRow key={task.id} task={task} />)}
          </div>
        </div>
      )}

      <CreateTaskDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addTask} teamMembers={teamMembers} />
    </div>
  );
}

function BacklogRow({ task }: { task: Task }) {
  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="p-3 flex items-center gap-3">
        <GripVertical className="w-4 h-4 text-muted-foreground shrink-0 cursor-grab" />
        <p className="text-sm font-medium flex-1 truncate">{task.title}</p>
        <Badge variant="outline" className={cn("text-[10px] capitalize shrink-0", priorityStyles[task.priority])}>{task.priority}</Badge>
        <span className="text-xs font-mono text-muted-foreground w-10 text-right shrink-0">{task.storyPoints} pts</span>
        <Badge variant="secondary" className="text-[10px] capitalize shrink-0">{task.status.replace("_", " ")}</Badge>
        {task.assignee ? (
          <Avatar className="w-6 h-6 shrink-0">
            <AvatarFallback className="text-[9px] bg-secondary text-secondary-foreground font-semibold">{task.assignee.avatar}</AvatarFallback>
          </Avatar>
        ) : (
          <div className="w-6 h-6 rounded-full border border-dashed border-muted-foreground/40 shrink-0" />
        )}
      </CardContent>
    </Card>
  );
}
