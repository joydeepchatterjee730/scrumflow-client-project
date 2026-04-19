/**
 * @deprecated Home route now uses `ScrumMasterDashboard` via `RoleHome`.
 * Kept for reference or deep links; new work should go to `pages/dashboards/`.
 */
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  CheckCircle2, Clock, AlertCircle, ListTodo, Users, Plus,
} from "lucide-react";
import { useProject } from "@/contexts/ProjectContext";
import { useActiveProject } from "@/contexts/ActiveProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateTaskDialog } from "@/components/dialogs/CreateTaskDialog";
import { CreateSprintDialog } from "@/components/dialogs/CreateSprintDialog";

export default function Dashboard() {
  const { tasks, sprints, teamMembers, addSprint } = useProject();
  const { selectedProjectId, selectedProject } = useActiveProject();
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateSprint, setShowCreateSprint] = useState(false);

  const activeSprint = sprints.find((s) => s.status === "active");
  const sprintTasks = activeSprint ? tasks.filter((t) => t.sprintId === activeSprint.id) : tasks;

  const completed = sprintTasks.filter((t) => t.status === "completed").length;
  const inProgress = sprintTasks.filter((t) => t.status === "in_progress").length;
  const todo = sprintTasks.filter((t) => t.status === "todo").length;
  const totalPoints = sprintTasks.reduce((a, t) => a + t.storyPoints, 0);
  const completedPoints = sprintTasks
    .filter((t) => t.status === "completed")
    .reduce((a, t) => a + t.storyPoints, 0);
  const progressPct = totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0;

  const stats = [
    { label: "Total Tasks", value: sprintTasks.length, icon: ListTodo, color: "text-primary" },
    { label: "Completed", value: completed, icon: CheckCircle2, color: "text-success" },
    { label: "In Progress", value: inProgress, icon: Clock, color: "text-warning" },
    { label: "To Do", value: todo, icon: AlertCircle, color: "text-muted-foreground" },
  ];

  // Generate burndown from real data
  const burndownData = activeSprint ? generateBurndown(sprintTasks, activeSprint) : [];
  const velocityData = generateVelocity(sprints, tasks);

  if (tasks.length === 0 && sprints.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <EmptyState
          icon={ListTodo}
          title="Get started"
          description="Create your first sprint and add tasks to begin tracking progress."
          actionLabel="Create Sprint"
          onAction={() => setShowCreateSprint(true)}
        />
        <CreateSprintDialog open={showCreateSprint} onOpenChange={setShowCreateSprint} onSubmit={addSprint} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          {activeSprint && (
            <p className="text-muted-foreground text-sm mt-1">
              {activeSprint.name}{activeSprint.goal ? ` · ${activeSprint.goal}` : ""}
            </p>
          )}
        </div>
        <button
          onClick={() => setShowCreateTask(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{s.label}</p>
                  <p className="text-3xl font-bold mt-1">{s.value}</p>
                </div>
                <s.icon className={`w-8 h-8 ${s.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sprint Progress */}
      {activeSprint && totalPoints > 0 && (
        <Card>
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold">{activeSprint.name} Progress</p>
                <p className="text-xs text-muted-foreground">{completedPoints} / {totalPoints} story points</p>
              </div>
              <Badge variant="secondary" className="font-mono text-xs">{progressPct}%</Badge>
            </div>
            <Progress value={progressPct} className="h-2" />
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      {(burndownData.length > 0 || velocityData.length > 0) && (
        <div className="grid lg:grid-cols-2 gap-4">
          {burndownData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Burndown Chart</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={burndownData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="ideal" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" dot={false} />
                    <Line type="monotone" dataKey="actual" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
          {velocityData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Team Velocity</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={velocityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="sprint" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="planned" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Team Workload */}
      {teamMembers.filter((m) => m.role === "developer").length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" /> Developer Workload
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {teamMembers
                .filter((m) => m.role === "developer")
                .map((dev) => {
                  const devTasks = sprintTasks.filter((t) => t.assignee?.id === dev.id);
                  const devCompleted = devTasks.filter((t) => t.status === "completed").length;
                  const devPoints = devTasks.reduce((a, t) => a + t.storyPoints, 0);
                  return (
                    <div key={dev.id} className="flex items-center gap-4">
                      <Avatar className="w-8 h-8 shrink-0">
                        <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">{dev.avatar}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium truncate">{dev.name}</p>
                          <span className="text-xs text-muted-foreground">{devCompleted}/{devTasks.length} tasks · {devPoints} pts</span>
                        </div>
                        <Progress value={devTasks.length > 0 ? (devCompleted / devTasks.length) * 100 : 0} className="h-1.5" />
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      <CreateTaskDialog
        open={showCreateTask}
        onOpenChange={setShowCreateTask}
        projectId={selectedProjectId}
        members={selectedProject?.members ?? []}
      />
      <CreateSprintDialog open={showCreateSprint} onOpenChange={setShowCreateSprint} onSubmit={addSprint} />
    </div>
  );
}

function generateBurndown(sprintTasks: any[], sprint: any) {
  if (sprintTasks.length === 0) return [];
  const totalPts = sprintTasks.reduce((a: number, t: any) => a + t.storyPoints, 0);
  const start = new Date(sprint.startDate);
  const end = new Date(sprint.endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const completedPts = sprintTasks.filter((t: any) => t.status === "completed").reduce((a: number, t: any) => a + t.storyPoints, 0);
  const today = new Date();
  const elapsed = Math.min(days, Math.max(0, Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))));

  return Array.from({ length: days + 1 }, (_, i) => ({
    day: `Day ${i}`,
    ideal: Math.round(totalPts - (totalPts / days) * i),
    actual: i <= elapsed ? Math.round(totalPts - (completedPts / Math.max(1, elapsed)) * i) : null,
  }));
}

function generateVelocity(sprints: any[], tasks: any[]) {
  return sprints
    .filter((s: any) => s.status === "completed" || s.status === "active")
    .map((s: any) => {
      const st = tasks.filter((t: any) => t.sprintId === s.id);
      return {
        sprint: s.name,
        planned: st.reduce((a: number, t: any) => a + t.storyPoints, 0),
        completed: st.filter((t: any) => t.status === "completed").reduce((a: number, t: any) => a + t.storyPoints, 0),
      };
    });
}
