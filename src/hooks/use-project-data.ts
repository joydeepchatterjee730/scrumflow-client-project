import { useState, useCallback } from "react";
import { type Task, type Sprint, type Discussion, type User, type TaskStatus, type Priority, type UserRole } from "@/data/mock-data";

const STORAGE_KEYS = {
  tasks: "scrumflow_tasks",
  sprints: "scrumflow_sprints",
  discussions: "scrumflow_discussions",
  team: "scrumflow_team",
};

function loadFromStorage<T>(key: string, fallback: T[]): T[] {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

export function useProjectData() {
  const [tasks, setTasks] = useState<Task[]>(() => loadFromStorage(STORAGE_KEYS.tasks, []));
  const [sprints, setSprints] = useState<Sprint[]>(() => loadFromStorage(STORAGE_KEYS.sprints, []));
  const [discussions, setDiscussions] = useState<Discussion[]>(() => loadFromStorage(STORAGE_KEYS.discussions, []));
  const [teamMembers, setTeamMembers] = useState<User[]>(() => loadFromStorage(STORAGE_KEYS.team, []));

  const addTask = useCallback((task: Omit<Task, "id" | "createdAt">) => {
    setTasks((prev) => {
      const newTask: Task = {
        ...task,
        id: `t${Date.now()}`,
        createdAt: new Date().toISOString().split("T")[0],
      };
      const updated = [...prev, newTask];
      saveToStorage(STORAGE_KEYS.tasks, updated);
      return updated;
    });
  }, []);

  const updateTaskStatus = useCallback((taskId: string, status: TaskStatus) => {
    setTasks((prev) => {
      const updated = prev.map((t) => (t.id === taskId ? { ...t, status } : t));
      saveToStorage(STORAGE_KEYS.tasks, updated);
      return updated;
    });
  }, []);

  const addSprint = useCallback((sprint: Omit<Sprint, "id">) => {
    setSprints((prev) => {
      const newSprint: Sprint = { ...sprint, id: `s${Date.now()}` };
      const updated = [...prev, newSprint];
      saveToStorage(STORAGE_KEYS.sprints, updated);
      return updated;
    });
  }, []);

  const updateSprintStatus = useCallback((sprintId: string, status: Sprint["status"]) => {
    setSprints((prev) => {
      const updated = prev.map((s) => (s.id === sprintId ? { ...s, status } : s));
      saveToStorage(STORAGE_KEYS.sprints, updated);
      return updated;
    });
  }, []);

  const addDiscussion = useCallback((discussion: Omit<Discussion, "id" | "createdAt" | "replies">) => {
    setDiscussions((prev) => {
      const newDiscussion: Discussion = {
        ...discussion,
        id: `d${Date.now()}`,
        createdAt: new Date().toISOString().split("T")[0],
        replies: 0,
      };
      const updated = [...prev, newDiscussion];
      saveToStorage(STORAGE_KEYS.discussions, updated);
      return updated;
    });
  }, []);

  const addTeamMember = useCallback((member: Omit<User, "id">) => {
    setTeamMembers((prev) => {
      const newMember: User = { ...member, id: `u${Date.now()}` };
      const updated = [...prev, newMember];
      saveToStorage(STORAGE_KEYS.team, updated);
      return updated;
    });
  }, []);

  return {
    tasks, sprints, discussions, teamMembers,
    addTask, updateTaskStatus,
    addSprint, updateSprintStatus,
    addDiscussion, addTeamMember,
    setTasks,
  };
}
