import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { ProjectProvider } from "@/contexts/ProjectContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import RoleHome from "@/pages/RoleHome";
import Board from "@/pages/Board";
import Backlog from "@/pages/Backlog";
import Sprints from "@/pages/Sprints";
import Discussions from "@/pages/Discussions";
import Team from "@/pages/Team";
import SettingsPage from "@/pages/Settings";
import Profile from "@/pages/Profile";
import Marketplace from "@/pages/Marketplace";
import Landing from "@/pages/Landing";
import SignIn from "@/pages/SignIn";
import SignUp from "@/pages/SignUp";
import SelectRole from "@/pages/SelectRole";
import LiveWorkspace from "@/pages/LiveWorkspace";
import GitHubInsights from "@/pages/GitHubInsights";
import RepositoryMonitor from "@/pages/RepositoryMonitor";
import CodebaseExplorer from "@/pages/CodebaseExplorer";
import ArchitectureViewer from "@/pages/ArchitectureViewer";
import AIInsights from "@/pages/AIInsights";
import Analytics from "@/pages/Analytics";
import Notifications from "@/pages/Notifications";
import TimeTracking from "@/pages/TimeTracking";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/landing" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RoleGuard({ allowed, children }: { allowed: string[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || !allowed.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <ProjectProvider>
            <Routes>
              <Route path="/landing" element={<PublicRoute><Landing /></PublicRoute>} />
              <Route path="/signin" element={<PublicRoute><SignIn /></PublicRoute>} />
              <Route path="/signup" element={<PublicRoute><SignUp /></PublicRoute>} />
              <Route path="/select-role" element={<ProtectedRoute><SelectRole /></ProtectedRoute>} />

              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/" element={<RoleHome />} />
                <Route path="/workspace" element={<LiveWorkspace />} />
                <Route path="/github-insights" element={<GitHubInsights />} />
                <Route path="/repository" element={<RepositoryMonitor />} />
                <Route path="/codebase" element={<CodebaseExplorer />} />
                <Route path="/architecture" element={<ArchitectureViewer />} />
                <Route path="/ai-insights" element={<AIInsights />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/time" element={<TimeTracking />} />
                <Route path="/board" element={<RoleGuard allowed={["scrum_master", "admin", "developer", "freelancer"]}><Board /></RoleGuard>} />
                <Route path="/backlog" element={<RoleGuard allowed={["scrum_master", "admin", "product_owner", "developer"]}><Backlog /></RoleGuard>} />
                <Route path="/sprints" element={<RoleGuard allowed={["scrum_master", "admin", "product_owner"]}><Sprints /></RoleGuard>} />
                <Route path="/discussions" element={<Discussions />} />
                <Route path="/team" element={<RoleGuard allowed={["scrum_master", "admin"]}><Team /></RoleGuard>} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </ProjectProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
