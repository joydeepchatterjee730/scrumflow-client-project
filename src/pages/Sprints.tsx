import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar, Target, Plus, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProject } from "@/contexts/ProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateSprintDialog } from "@/components/dialogs/CreateSprintDialog";

const statusStyles = {
  active: "bg-success/10 text-success border-success/20",
  completed: "bg-muted text-muted-foreground border-border",
  planning: "bg-info/10 text-info border-info/20",
};

export default function Sprints() {
  const { sprints, tasks, addSprint } = useProject();
  const [showCreate, setShowCreate] = useState(false);

  if (sprints.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Sprints</h1>
        <EmptyState
          icon={Zap}
          title="No sprints created"
          description="Create your first sprint to start planning and tracking work."
          actionLabel="Create Sprint"
          onAction={() => setShowCreate(true)}
        />
        <CreateSprintDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addSprint} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Sprints</h1>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" /> New Sprint
        </button>
      </div>

      <div className="grid gap-4">
        {sprints.map((sprint) => {
          const sprintTasks = tasks.filter((t) => t.sprintId === sprint.id);
          const completed = sprintTasks.filter((t) => t.status === "completed").length;
          const totalPts = sprintTasks.reduce((a, t) => a + t.storyPoints, 0);
          const completedPts = sprintTasks.filter((t) => t.status === "completed").reduce((a, t) => a + t.storyPoints, 0);
          const pct = totalPts > 0 ? Math.round((completedPts / totalPts) * 100) : 0;

          return (
            <Card key={sprint.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">{sprint.name}</h3>
                      <Badge variant="outline" className={cn("text-xs capitalize", statusStyles[sprint.status])}>{sprint.status}</Badge>
                    </div>
                    {sprint.goal && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                        <Target className="w-3.5 h-3.5" />
                        <span>{sprint.goal}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{sprint.startDate} → {sprint.endDate}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-muted-foreground">{completed}/{sprintTasks.length} tasks · {completedPts}/{totalPts} pts</span>
                      <span className="text-xs font-mono font-medium">{pct}%</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <CreateSprintDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addSprint} />
    </div>
  );
}
