import React, { createContext, useContext } from "react";
import { useProjectData } from "@/hooks/use-project-data";

type ProjectContextType = ReturnType<typeof useProjectData>;

const ProjectContext = createContext<ProjectContextType | null>(null);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const data = useProjectData();
  return <ProjectContext.Provider value={data}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject must be used within ProjectProvider");
  return ctx;
}
