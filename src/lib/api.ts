const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export const getTokens = () => {
  return {
    access: localStorage.getItem("access_token"),
    refresh: localStorage.getItem("refresh_token")
  };
};

export const setTokens = (access: string, refresh: string) => {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
};

export const clearTokens = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};

// Global fetch wrapper acting as an interceptor
export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  let { access } = getTokens();
  
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  } as Record<string, string>;

  if (access) {
    headers["Authorization"] = `Bearer ${access}`;
  }

  const config = {
    ...options,
    headers,
  };

  let response = await fetch(url, config);

  // Handle 401 Unauthorized by attempting to refresh token
  if (response.status === 401) {
    const { refresh } = getTokens();
    
    if (refresh) {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refresh })
        });
        
        if (refreshRes.ok) {
          const newTokens = await refreshRes.json();
          // Update tokens
          setTokens(newTokens.access_token, process.env.VITE_KEEP_REFRESH || refresh);
          
          // Retry original request
          headers["Authorization"] = `Bearer ${newTokens.access_token}`;
          response = await fetch(url, { ...config, headers });
        } else {
          // Refresh failed, logout
          clearTokens();
          window.location.href = "/signin";
        }
      } catch (e) {
        clearTokens();
        window.location.href = "/signin";
      }
    } else {
      clearTokens();
      // Only redirect if we are not already going to /signin or /signup
      if (window.location.pathname !== "/signin" && window.location.pathname !== "/signup") {
          window.location.href = "/signin";
      }
    }
  }

  return response;
}

export type LivePackSource = "github" | "mock";

/** Unified GitHub sync payload for the repository monitor (`GET /github-api/live-pack`). */
export async function fetchLivePack(branch?: string): Promise<Response> {
  const q = branch ? `?branch=${encodeURIComponent(branch)}` : "";
  return apiFetch(`/github-api/live-pack${q}`);
}

/** Persist recent commits into the DB for the current user’s first accessible project (`POST /github-api/sync-now`). */
export async function triggerGithubSync(projectId?: number, branch?: string): Promise<Response> {
  const params = new URLSearchParams();
  if (projectId != null) params.set("project_id", String(projectId));
  if (branch) params.set("branch", branch);
  const qs = params.toString();
  return apiFetch(`/github-api/sync-now${qs ? `?${qs}` : ""}`, { method: "POST" });
}

// --- Notifications (Phase 5) ---

export interface NotificationItem {
  id: number;
  user_id: number;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface PaginatedNotifications {
  items: NotificationItem[];
  total: number;
  page: number;
  size: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export function fetchNotifications(params: {
  page?: number;
  size?: number;
  unread_only?: boolean;
}): Promise<Response> {
  const sp = new URLSearchParams();
  sp.set("page", String(params.page ?? 1));
  sp.set("size", String(params.size ?? 20));
  if (params.unread_only) sp.set("unread_only", "true");
  return apiFetch(`/notifications?${sp.toString()}`);
}

export function fetchUnreadNotificationCount(): Promise<Response> {
  return apiFetch("/notifications/unread-count");
}

export function markNotificationRead(notificationId: number): Promise<Response> {
  return apiFetch(`/notifications/${notificationId}/read`, { method: "POST" });
}

export function markAllNotificationsRead(): Promise<Response> {
  return apiFetch("/notifications/read-all", { method: "POST" });
}

export function deleteNotification(notificationId: number): Promise<Response> {
  return apiFetch(`/notifications/${notificationId}`, { method: "DELETE" });
}

// --- Projects & AI insights (Phase 6) ---

export interface ProjectMemberBrief {
  id: number;
  full_name: string;
  email: string;
  role?: string;
}

export interface ProjectSummary {
  id: number;
  name: string;
  description?: string | null;
  created_by: number;
  members?: ProjectMemberBrief[];
}

export function fetchProjects(): Promise<Response> {
  return apiFetch("/projects/");
}

export interface AiInsightBlock {
  id: number;
  type: string;
  title: string;
  description: string;
  confidence: number;
  priority: string;
  data: Record<string, unknown>;
  timestamp: string;
  actionable: boolean;
}

export interface AiInsightsPayload {
  insights: AiInsightBlock[];
  summary: {
    total_insights: number;
    high_priority: number;
    medium_priority: number;
    low_priority: number;
    confidence_score: number;
    generated_at: string;
  };
  weekly_summary: {
    changes_this_week: number;
    modules_at_risk: string[];
    sprint_delayed: boolean;
    team_workload_imbalance: boolean;
    suggested_priorities: string[];
    most_active_developer: string;
    unmaintained_modules: string[];
    code_complexity_warning: boolean;
  };
}

export function fetchAiInsights(projectId: number): Promise<Response> {
  return apiFetch(`/ai-insights/${projectId}`);
}

// --- Tasks & time tracking (Phase 7) ---

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface UserBrief {
  id: number;
  full_name: string;
  email: string;
  role?: string;
}

export interface TaskApi {
  id: number;
  project_id: number;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  sprint_id?: number | null;
  assignee_id?: number | null;
  assignee?: UserBrief | null;
  created_at?: string;
  updated_at?: string;
}

export function fetchProjectTasks(projectId: number, page = 1, size = 50): Promise<Response> {
  return apiFetch(`/tasks/project/${projectId}?page=${page}&size=${size}`);
}

export interface TimerApi {
  time_log_id: number;
  task_id: number;
  start_time: string;
  is_active: boolean;
  duration_seconds?: number | null;
}

export interface TimeLogApi {
  id: number;
  task_id: number;
  user_id: number;
  start_time: string;
  end_time?: string | null;
  duration_seconds: number;
}

export function fetchActiveTimers(): Promise<Response> {
  return apiFetch("/time-tracking/active");
}

export function fetchUserTimeLogs(limit = 100): Promise<Response> {
  return apiFetch(`/time-tracking/user/logs?limit=${limit}`);
}

export function fetchUserTotalTime(days = 7): Promise<Response> {
  return apiFetch(`/time-tracking/user/total?days=${days}`);
}

export function startTaskTimer(taskId: number): Promise<Response> {
  return apiFetch(`/time-tracking/tasks/${taskId}/start`, { method: "POST" });
}

export function stopTaskTimer(taskId: number): Promise<Response> {
  return apiFetch(`/time-tracking/tasks/${taskId}/stop`, { method: "POST" });
}

// --- Sprints & task mutations (Board / Backlog) ---

export interface SprintApi {
  id: number;
  project_id: number;
  name: string;
  goal?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status: string;
}

export function fetchProjectSprints(projectId: number): Promise<Response> {
  return apiFetch(`/sprints/project/${projectId}`);
}

export function createTask(body: {
  project_id: number;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  sprint_id?: number | null;
  assignee_id?: number | null;
}): Promise<Response> {
  return apiFetch("/tasks/", { method: "POST", body: JSON.stringify(body) });
}

export function updateTask(
  taskId: number,
  body: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    sprint_id?: number | null;
    assignee_id?: number | null;
  },
): Promise<Response> {
  return apiFetch(`/tasks/${taskId}`, { method: "PUT", body: JSON.stringify(body) });
}
