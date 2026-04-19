import type { Priority, Sprint, Task } from "@/data/mock-data";

const PRIORITY_ORDER: Record<Priority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function compareTasksByPriority(a: Task, b: Task): number {
  return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
}

export function createBurndownSeries(sprintTasks: Task[], sprint: Sprint) {
  if (sprintTasks.length === 0) return [];
  const totalPts = sprintTasks.reduce((a, t) => a + t.storyPoints, 0);
  const start = new Date(sprint.startDate);
  const end = new Date(sprint.endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const completedPts = sprintTasks
    .filter((t) => t.status === "completed")
    .reduce((a, t) => a + t.storyPoints, 0);
  const today = new Date();
  const elapsed = Math.min(
    days,
    Math.max(0, Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))),
  );

  return Array.from({ length: days + 1 }, (_, i) => ({
    day: `D${i}`,
    ideal: Math.round(totalPts - (totalPts / days) * i),
    actual:
      i <= elapsed
        ? Math.round(totalPts - (completedPts / Math.max(1, elapsed)) * Math.min(i, elapsed))
        : null,
  }));
}

export function createVelocitySeries(sprints: Sprint[], tasks: Task[]) {
  return sprints
    .filter((s) => s.status === "completed" || s.status === "active")
    .map((s) => {
      const st = tasks.filter((t) => t.sprintId === s.id);
      return {
        sprint: s.name,
        planned: st.reduce((a, t) => a + t.storyPoints, 0),
        completed: st.filter((t) => t.status === "completed").reduce((a, t) => a + t.storyPoints, 0),
      };
    });
}

export function taskMatchesAssignee(task: Task, fullName: string): boolean {
  if (!task.assignee || !fullName.trim()) return false;
  const a = task.assignee.name.trim().toLowerCase();
  const b = fullName.trim().toLowerCase();
  if (a === b) return true;
  const af = a.split(/\s+/)[0];
  const bf = b.split(/\s+/)[0];
  return af.length > 1 && bf.length > 1 && af === bf;
}
