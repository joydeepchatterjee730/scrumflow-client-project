export type TaskStatus = "todo" | "in_progress" | "completed";
export type Priority = "low" | "medium" | "high" | "critical";
export type UserRole = "admin" | "scrum_master" | "product_owner" | "developer";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  members: User[];
}

export interface Sprint {
  id: string;
  name: string;
  projectId: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: "planning" | "active" | "completed";
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  storyPoints: number;
  assignee?: User;
  sprintId?: string;
  projectId: string;
  createdAt: string;
}

export interface Discussion {
  id: string;
  projectId: string;
  title: string;
  author: User;
  content: string;
  createdAt: string;
  replies: number;
}

export const currentUser: User = {
  id: "u1",
  name: "Alex Morgan",
  email: "alex@scrumflow.io",
  avatar: "AM",
  role: "scrum_master",
};

export const teamMembers: User[] = [
  currentUser,
  { id: "u2", name: "Sam Chen", email: "sam@scrumflow.io", avatar: "SC", role: "developer" },
  { id: "u3", name: "Jordan Lee", email: "jordan@scrumflow.io", avatar: "JL", role: "developer" },
  { id: "u4", name: "Taylor Kim", email: "taylor@scrumflow.io", avatar: "TK", role: "product_owner" },
  { id: "u5", name: "Casey Rivera", email: "casey@scrumflow.io", avatar: "CR", role: "developer" },
  { id: "u6", name: "Morgan Patel", email: "morgan@scrumflow.io", avatar: "MP", role: "admin" },
];

export const projects: Project[] = [
  {
    id: "p1",
    name: "ScrumFlow Platform",
    key: "SF",
    description: "Internal scrum management tool",
    members: teamMembers,
  },
  {
    id: "p2",
    name: "Mobile App",
    key: "MA",
    description: "Cross-platform mobile application",
    members: teamMembers.slice(0, 4),
  },
];

export const sprints: Sprint[] = [
  { id: "s1", name: "Sprint 14", projectId: "p1", goal: "Complete auth flow & dashboard", startDate: "2026-02-02", endDate: "2026-02-15", status: "active" },
  { id: "s2", name: "Sprint 13", projectId: "p1", goal: "API integration & testing", startDate: "2026-01-19", endDate: "2026-02-01", status: "completed" },
  { id: "s3", name: "Sprint 15", projectId: "p1", goal: "Kanban board & notifications", startDate: "2026-02-16", endDate: "2026-03-01", status: "planning" },
];

export const tasks: Task[] = [
  { id: "t1", title: "Implement user authentication", description: "Set up login and registration", status: "completed", priority: "critical", storyPoints: 8, assignee: teamMembers[1], sprintId: "s1", projectId: "p1", createdAt: "2026-02-02" },
  { id: "t2", title: "Design dashboard layout", description: "Create responsive dashboard with charts", status: "completed", priority: "high", storyPoints: 5, assignee: teamMembers[2], sprintId: "s1", projectId: "p1", createdAt: "2026-02-02" },
  { id: "t3", title: "Build Kanban board", description: "Drag-and-drop task board", status: "in_progress", priority: "high", storyPoints: 13, assignee: teamMembers[1], sprintId: "s1", projectId: "p1", createdAt: "2026-02-03" },
  { id: "t4", title: "Sprint planning API", description: "REST endpoints for sprint management", status: "in_progress", priority: "medium", storyPoints: 8, assignee: teamMembers[4], sprintId: "s1", projectId: "p1", createdAt: "2026-02-04" },
  { id: "t5", title: "Notification system", description: "Real-time alerts for task updates", status: "todo", priority: "medium", storyPoints: 5, assignee: teamMembers[2], sprintId: "s1", projectId: "p1", createdAt: "2026-02-05" },
  { id: "t6", title: "User profile settings", description: "Profile editing and preferences", status: "todo", priority: "low", storyPoints: 3, assignee: teamMembers[4], sprintId: "s1", projectId: "p1", createdAt: "2026-02-05" },
  { id: "t7", title: "Burndown chart component", description: "Visualize sprint progress", status: "in_progress", priority: "high", storyPoints: 5, assignee: teamMembers[2], sprintId: "s1", projectId: "p1", createdAt: "2026-02-03" },
  { id: "t8", title: "Role-based access control", description: "Implement RBAC middleware", status: "todo", priority: "critical", storyPoints: 8, sprintId: "s1", projectId: "p1", createdAt: "2026-02-06" },
  { id: "t9", title: "Backlog prioritization", description: "Drag to reorder backlog items", status: "todo", priority: "medium", storyPoints: 5, projectId: "p1", createdAt: "2026-02-01" },
  { id: "t10", title: "Discussion threads", description: "Project discussion board", status: "todo", priority: "low", storyPoints: 8, projectId: "p1", createdAt: "2026-02-01" },
];

export const discussions: Discussion[] = [
  { id: "d1", projectId: "p1", title: "Sprint 14 retrospective notes", author: teamMembers[0], content: "Let's discuss what went well and what we can improve.", createdAt: "2026-02-08", replies: 5 },
  { id: "d2", projectId: "p1", title: "API design decisions for v2", author: teamMembers[3], content: "Should we move to GraphQL or stick with REST?", createdAt: "2026-02-07", replies: 12 },
  { id: "d3", projectId: "p1", title: "Code review guidelines", author: teamMembers[1], content: "Proposing new standards for PRs and reviews.", createdAt: "2026-02-06", replies: 8 },
];

export const burndownData = [
  { day: "Day 1", ideal: 55, actual: 55 },
  { day: "Day 2", ideal: 50, actual: 52 },
  { day: "Day 3", ideal: 45, actual: 48 },
  { day: "Day 4", ideal: 40, actual: 44 },
  { day: "Day 5", ideal: 35, actual: 38 },
  { day: "Day 6", ideal: 30, actual: 33 },
  { day: "Day 7", ideal: 25, actual: 29 },
  { day: "Day 8", ideal: 20, actual: 24 },
  { day: "Day 9", ideal: 15, actual: null },
  { day: "Day 10", ideal: 10, actual: null },
];

export const velocityData = [
  { sprint: "S10", planned: 34, completed: 30 },
  { sprint: "S11", planned: 40, completed: 38 },
  { sprint: "S12", planned: 42, completed: 35 },
  { sprint: "S13", planned: 38, completed: 37 },
  { sprint: "S14", planned: 55, completed: 24 },
];
