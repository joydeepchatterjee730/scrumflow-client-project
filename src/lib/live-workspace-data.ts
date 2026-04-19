/**
 * Live Engineering Workspace — shared types and demo snapshot.
 * Replace `createLiveWorkspaceMock()` with API responses when backend is wired.
 */

export interface LiveWorkspaceKpis {
  commitsToday: number;
  filesChangedWeek: number;
  openPullRequests: number;
  buildStatus: "passing" | "failing" | "running";
  activeDevelopers: number;
  sprintCompletionPct: number;
}

export interface TreeNode {
  type: "folder" | "file";
  name: string;
  path?: string;
  children?: TreeNode[];
}

export interface ChangedFileEvent {
  id: string;
  path: string;
  change: "modified" | "added" | "deleted";
  author: string;
  at: string;
}

export interface LiveWorkspaceSnapshot {
  repo: { name: string; owner: string; branch: string; defaultBranch: string };
  kpis: LiveWorkspaceKpis;
  dailyCommits: { date: string; commits: number }[];
  contributorCommits: { name: string; commits: number }[];
  repoGrowth: { week: string; cumulativeFiles: number }[];
  fileTree: TreeNode[];
  fileContents: Record<string, string>;
  mermaid: {
    frontendFlow: string;
    backendFlow: string;
    dbRelations: string;
    apiMap: string;
  };
  techStack: { label: string; category: "frontend" | "backend" | "data" | "ops" }[];
  changedFilesSeed: ChangedFileEvent[];
  ai: {
    weeklyProgress: string;
    risks: string[];
    nextPriorities: string[];
    sprintPrediction: string;
  };
}

export const LIVE_FILE_PLACEHOLDER = "// Select a file from the tree";

export function createLiveWorkspaceMock(): LiveWorkspaceSnapshot {
  return {
    repo: {
      name: "scrumflow-premium",
      owner: "your-org",
      branch: "main",
      defaultBranch: "main",
    },
    kpis: {
      commitsToday: 14,
      filesChangedWeek: 28,
      openPullRequests: 4,
      buildStatus: "passing",
      activeDevelopers: 5,
      sprintCompletionPct: 78,
    },
    dailyCommits: [
      { date: "Mon", commits: 6 },
      { date: "Tue", commits: 11 },
      { date: "Wed", commits: 8 },
      { date: "Thu", commits: 14 },
      { date: "Fri", commits: 9 },
      { date: "Sat", commits: 2 },
      { date: "Sun", commits: 3 },
    ],
    contributorCommits: [
      { name: "Alex", commits: 42 },
      { name: "Sam", commits: 31 },
      { name: "Jordan", commits: 24 },
      { name: "Taylor", commits: 18 },
      { name: "Casey", commits: 12 },
    ],
    repoGrowth: [
      { week: "W1", cumulativeFiles: 120 },
      { week: "W2", cumulativeFiles: 186 },
      { week: "W3", cumulativeFiles: 241 },
      { week: "W4", cumulativeFiles: 298 },
      { week: "W5", cumulativeFiles: 356 },
      { week: "W6", cumulativeFiles: 412 },
    ],
    fileTree: [
      {
        type: "folder",
        name: "src",
        children: [
          {
            type: "folder",
            name: "pages",
            children: [
              { type: "file", name: "LiveWorkspace.tsx", path: "src/pages/LiveWorkspace.tsx" },
              { type: "file", name: "RoleHome.tsx", path: "src/pages/RoleHome.tsx" },
            ],
          },
          {
            type: "folder",
            name: "components",
            children: [
              { type: "folder", name: "workspace", children: [{ type: "file", name: "LiveMermaidPanel.tsx", path: "src/components/workspace/LiveMermaidPanel.tsx" }] },
            ],
          },
          { type: "file", name: "App.tsx", path: "src/App.tsx" },
          { type: "file", name: "main.tsx", path: "src/main.tsx" },
        ],
      },
      {
        type: "folder",
        name: "backend",
        children: [
          {
            type: "folder",
            name: "app",
            children: [
              { type: "file", name: "main.py", path: "backend/app/main.py" },
              { type: "file", name: "models.py", path: "backend/app/models.py" },
            ],
          },
        ],
      },
    ],
    fileContents: {
      "src/App.tsx": `import { Toaster } from "@/components/ui/toaster";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import LiveWorkspace from "@/pages/LiveWorkspace";

export default function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/workspace" element={<LiveWorkspace />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </>
  );
}`,
      "src/main.tsx": `import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);`,
      "src/pages/LiveWorkspace.tsx": `/** Live Engineering Workspace — flagship route */`,
      "src/pages/RoleHome.tsx": `/** Role-based dashboard router */`,
      "src/components/workspace/LiveMermaidPanel.tsx": `/** Mermaid renderer for architecture */`,
      "backend/app/main.py": `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="ScrumFlow API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"status": "healthy"}`,
      "backend/app/models.py": `from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False)`,
    },
    mermaid: {
      frontendFlow: `flowchart LR
    subgraph Client["Browser"]
      UI[React + Vite]
    end
    subgraph State["State"]
      RQ[TanStack Query]
      AC[Auth Context]
    end
    UI --> RQ
    UI --> AC
    RQ -->|REST + WS| API["FastAPI /api"]`,
      backendFlow: `flowchart TB
    subgraph API["FastAPI"]
      R[Router: auth, tasks, github]
      MW[Middleware: CORS, JWT]
    end
    subgraph Svc["Services"]
      GH[GitHub integration]
      NT[Notifications]
    end
    MW --> R
    R --> GH
    R --> NT
    R --> DB[(MySQL / SQLAlchemy)]`,
      dbRelations: `erDiagram
    USER ||--o{ PROJECT_MEMBER : "has role in"
    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ SPRINT : schedules
    USER ||--o{ TASK : assigned_to
    SPRINT ||--o{ TASK : includes`,
      apiMap: `flowchart LR
    subgraph Public["Public"]
      A["/api/auth"]
    end
    subgraph Protected["JWT"]
      T["/api/tasks"]
      P["/api/projects"]
      G["/api/github"]
      W["/api/workspace"]
    end
    A --> T
    A --> P
    A --> G
    A --> W`,
    },
    techStack: [
      { label: "React", category: "frontend" },
      { label: "TypeScript", category: "frontend" },
      { label: "Vite", category: "frontend" },
      { label: "Tailwind CSS", category: "frontend" },
      { label: "shadcn/ui", category: "frontend" },
      { label: "Recharts", category: "frontend" },
      { label: "Mermaid", category: "frontend" },
      { label: "FastAPI", category: "backend" },
      { label: "Python", category: "backend" },
      { label: "SQLAlchemy", category: "backend" },
      { label: "Pydantic", category: "backend" },
      { label: "MySQL", category: "data" },
      { label: "JWT", category: "ops" },
      { label: "GitHub API", category: "ops" },
      { label: "WebSockets", category: "ops" },
    ],
    changedFilesSeed: [
      {
        id: "cf1",
        path: "src/pages/LiveWorkspace.tsx",
        change: "modified",
        author: "Alex",
        at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
      },
      {
        id: "cf2",
        path: "backend/app/routes/workspace.py",
        change: "modified",
        author: "Sam",
        at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      },
      {
        id: "cf3",
        path: "src/lib/live-workspace-data.ts",
        change: "added",
        author: "Jordan",
        at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      },
      {
        id: "cf4",
        path: "legacy/temp.txt",
        change: "deleted",
        author: "Taylor",
        at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      },
    ],
    ai: {
      weeklyProgress:
        "Delivery cadence is steady: 78% sprint completion with fewer carry-overs than last cycle. Frontend and API layers are aligned on task IDs.",
      risks: [
        "Open PR queue could delay integration if reviews slip past mid-week.",
        "One critical task still unassigned in the active sprint.",
      ],
      nextPriorities: [
        "Land workspace WebSocket events for live file feed.",
        "Tighten GitHub sync error handling before the next release cut.",
        "Schedule backlog grooming for ambiguous stories.",
      ],
      sprintPrediction:
        "At current velocity, ~90% of planned scope is likely completable by sprint end if blockers are cleared by Wednesday.",
    },
  };
}
