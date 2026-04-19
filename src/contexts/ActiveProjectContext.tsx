import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProjects, type ProjectSummary } from "@/lib/api";

const STORAGE_KEY = "scrumflow_api_project_id";

export interface ActiveProjectContextValue {
  projects: ProjectSummary[];
  isLoading: boolean;
  error: Error | null;
  selectedProjectId: number | null;
  selectedProject: ProjectSummary | null;
  setSelectedProjectId: (id: number) => void;
  refetchProjects: () => void;
}

const ActiveProjectContext = createContext<ActiveProjectContextValue | null>(null);

export function ActiveProjectProvider({ children }: { children: ReactNode }) {
  const [selectedId, setSelectedIdState] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const n = parseInt(raw, 10);
        return Number.isFinite(n) ? n : null;
      }
    } catch {
      /* ignore */
    }
    return null;
  });

  const {
    data: projects = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const res = await fetchProjects();
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = typeof body?.detail === "string" ? body.detail : "Failed to load projects";
        throw new Error(detail);
      }
      return body as ProjectSummary[];
    },
    staleTime: 60_000,
    retry: 1,
  });

  useEffect(() => {
    if (!projects.length) return;
    const valid = selectedId != null && projects.some((p) => p.id === selectedId);
    if (!valid) {
      const next = projects[0].id;
      setSelectedIdState(next);
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        /* ignore */
      }
    }
  }, [projects, selectedId]);

  const setSelectedProjectId = useCallback((id: number) => {
    setSelectedIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      /* ignore */
    }
  }, []);

  const selectedProject = useMemo(
    () => (selectedId != null ? projects.find((p) => p.id === selectedId) ?? null : null),
    [projects, selectedId],
  );

  const value = useMemo<ActiveProjectContextValue>(
    () => ({
      projects,
      isLoading,
      error: error instanceof Error ? error : null,
      selectedProjectId: selectedId,
      selectedProject,
      setSelectedProjectId,
      refetchProjects: () => {
        void refetch();
      },
    }),
    [projects, isLoading, error, selectedId, selectedProject, setSelectedProjectId, refetch],
  );

  return <ActiveProjectContext.Provider value={value}>{children}</ActiveProjectContext.Provider>;
}

export function useActiveProject(): ActiveProjectContextValue {
  const ctx = useContext(ActiveProjectContext);
  if (!ctx) throw new Error("useActiveProject must be used within ActiveProjectProvider");
  return ctx;
}
