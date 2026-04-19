/**
 * Premium Live Engineering Workspace - Flagship SaaS Feature
 * Updated with premium dashboard components
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Activity, 
  Users, 
  GitBranch, 
  Package, 
  Brain,
  Zap,
  TrendingUp,
  AlertTriangle,
  Clock,
  Code,
  Search,
  Bell,
  Eye,
  RefreshCw,
  FileText
} from 'lucide-react';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';

interface WorkspaceData {
  project: {
    id: number;
    name: string;
    description: string;
  };
  repository: {
    name: string;
    owner: string;
    branch: string;
    last_sync: string;
    default_branch: string;
    language: string;
    stars: number;
    forks: number;
  };
  kpi_metrics: {
    total_commits_week: number;
    active_contributors: number;
    files_changed: number;
    sprint_completion: number;
    open_tasks: number;
    velocity_score: number;
    risk_level: string;
    code_health_score: number;
  };
  recent_commits: Array<{
    id: number;
    commit_hash: string;
    author_name: string;
    author_email: string;
    message: string;
    commit_timestamp: string;
    additions: number;
    deletions: number;
    changed_files: number;
    branch: string;
  }>;
  commit_analytics: {
    daily_commits: Array<{ date: string; commits: number }>;
    weekly_activity: Array<{ week: string; contributors: number; commits: number }>;
    module_progress: Array<{ module: string; completion: number }>;
    commit_heatmap: Array<{ day: string; hour: number; intensity: number }>;
    sprint_velocity: Array<{ sprint: string; velocity: number; target: number }>;
  };
  codebase_structure: {
    frontend: Array<{ name: string; type: string; changed: boolean }>;
    backend: Array<{ name: string; type: string; changed: boolean }>;
    database: Array<{ name: string; type: string; changed: boolean }>;
  };
  architecture_diagrams: {
    system_architecture: string;
    dependency_map: string;
    api_flow: string;
    user_role_flow: string;
  };
  tech_stack: {
    frontend: string[];
    backend: string[];
    database: string[];
    other: string[];
  };
  changed_files: Array<{
    filename: string;
    author: string;
    timestamp: string;
    type: string;
    size: number;
  }>;
  ui_previews: Array<{
    component: string;
    preview_url: string;
    last_updated: string;
  }>;
  notifications: Array<{
    id: number;
    type: string;
    message: string;
    timestamp: string;
    read: boolean;
  }>;
  user_role: string;
}

const LiveEngineeringWorkspace: React.FC<{ projectId: number }> = ({ projectId }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceData | null>(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>('7d');
  const [selectedBranch, setSelectedBranch] = useState<string>('main');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const mockData: WorkspaceData = {
          project: {
            id: projectId,
            name: 'ScrumFlow Platform',
            description: 'Premium SaaS Agile Project Management Platform with Live Engineering Workspace'
          },
          repository: {
            name: 'scrumflow-premium',
            owner: 'demo-user',
            branch: 'main',
            last_sync: new Date().toISOString(),
            default_branch: 'main',
            language: 'TypeScript',
            stars: 42,
            forks: 8
          },
          kpi_metrics: {
            total_commits_week: 127,
            active_contributors: 5,
            files_changed: 34,
            sprint_completion: 78,
            open_tasks: 12,
            velocity_score: 85,
            risk_level: 'low',
            code_health_score: 92
          },
          recent_commits: [
            {
              id: 1,
              commit_hash: 'abc123',
              author_name: 'John Doe',
              author_email: 'john@example.com',
              message: 'Add premium dashboard components',
              commit_timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
              additions: 245,
              deletions: 89,
              changed_files: 12,
              branch: 'main'
            },
            {
              id: 2,
              commit_hash: 'def456',
              author_name: 'Jane Smith',
              author_email: 'jane@example.com',
              message: 'Implement real-time WebSocket updates',
              commit_timestamp: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
              additions: 156,
              deletions: 34,
              changed_files: 8,
              branch: 'main'
            }
          ],
          commit_analytics: {
            daily_commits: [
              { date: '2024-04-12', commits: 15 },
              { date: '2024-04-13', commits: 23 },
              { date: '2024-04-14', commits: 18 },
              { date: '2024-04-15', commits: 31 },
              { date: '2024-04-16', commits: 27 },
              { date: '2024-04-17', commits: 19 },
              { date: '2024-04-18', commits: 22 }
            ],
            weekly_activity: [
              { week: 'Week 1', contributors: 3, commits: 45 },
              { week: 'Week 2', contributors: 4, commits: 67 },
              { week: 'Week 3', contributors: 5, commits: 89 },
              { week: 'Week 4', contributors: 5, commits: 127 }
            ],
            module_progress: [
              { module: 'Frontend', completion: 85 },
              { module: 'Backend', completion: 92 },
              { module: 'Database', completion: 78 },
              { module: 'Integration', completion: 71 }
            ],
            commit_heatmap: [
              { day: 'Mon', hour: 9, intensity: 3 },
              { day: 'Mon', hour: 14, intensity: 5 },
              { day: 'Tue', hour: 10, intensity: 2 },
              { day: 'Tue', hour: 16, intensity: 4 }
            ],
            sprint_velocity: [
              { sprint: 'Sprint 1', velocity: 45, target: 50 },
              { sprint: 'Sprint 2', velocity: 67, target: 60 },
              { sprint: 'Sprint 3', velocity: 89, target: 80 },
              { sprint: 'Sprint 4', velocity: 127, target: 100 }
            ]
          },
          codebase_structure: {
            frontend: [
              { name: 'pages', type: 'folder', changed: true },
              { name: 'components', type: 'folder', changed: true },
              { name: 'hooks', type: 'folder', changed: false },
              { name: 'utils', type: 'folder', changed: false }
            ],
            backend: [
              { name: 'routes', type: 'folder', changed: true },
              { name: 'services', type: 'folder', changed: true },
              { name: 'models', type: 'folder', changed: false }
            ],
            database: [
              { name: 'migrations', type: 'folder', changed: false },
              { name: 'seeds', type: 'folder', changed: false }
            ]
          },
          architecture_diagrams: {
            system_architecture: 'graph TD\n  A[React Frontend] --> B[FastAPI Backend]\n  B --> C[MySQL Database]\n  B --> D[GitHub Sync Engine]',
            dependency_map: 'graph LR\n  components --> services\n  services --> models\n  models --> database\n  database --> cache',
            api_flow: 'graph TB\n  Client --> API\n  API --> Service\n  Service --> Database\n  Database --> Response',
            user_role_flow: 'graph TD\n  Developer --> FullAccess\n  ScrumMaster --> ReadOnly\n  ProductOwner --> Summary'
          },
          tech_stack: {
            frontend: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
            backend: ['FastAPI', 'SQLAlchemy', 'Pydantic'],
            database: ['MySQL'],
            other: ['GitHub Webhooks', 'WebSockets', 'JWT']
          },
          changed_files: [
            {
              filename: 'src/pages/Workspace.tsx',
              author: 'John Doe',
              timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
              type: 'modified',
              size: 2456
            },
            {
              filename: 'src/components/Dashboard.tsx',
              author: 'Jane Smith',
              timestamp: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
              type: 'added',
              size: 1234
            }
          ],
          ui_previews: [
            {
              component: 'Dashboard',
              preview_url: '/api/previews/dashboard',
              last_updated: new Date(Date.now() - 1000 * 60 * 1).toISOString()
            }
          ],
          notifications: [
            {
              id: 1,
              type: 'push',
              message: 'New push detected in main branch',
              timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
              read: false
            },
            {
              id: 2,
              type: 'contributor',
              message: 'New contributor joined the project',
              timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
              read: false
            }
          ],
          user_role: 'developer'
        };

        await new Promise(resolve => setTimeout(resolve, 1500));
        
        setWorkspaceData(mockData);
      } catch (err) {
        setError('Failed to load workspace data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [projectId]);

  const handleRefresh = () => {
    window.location.reload();
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'high': return 'text-orange-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="workspace">
        <div className="grid gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="workspace">
        <ErrorState
          title="Workspace Error"
          description="Unable to load workspace data"
          onRetry={handleRefresh}
        />
      </div>
    );
  }

  if (!workspaceData) {
    return null;
  }

  return (
    <div className="workspace">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {workspaceData.project.name}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Premium Live Engineering Workspace
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">Last 24 hours</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="main">main</SelectItem>
                <SelectItem value="develop">develop</SelectItem>
                <SelectItem value="feature/test">feature/test</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center space-x-2">
              <Input
                placeholder="Search workspace..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
              />
              <Button variant="outline" size="sm">
                <Search className="h-4 w-4 mr-2" />
              </Button>
            </div>
          </div>
        </div>

        {/* KPI Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">Total Commits</CardTitle>
              <GitBranch className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{workspaceData.kpi_metrics.total_commits_week}</div>
              <p className="text-xs text-blue-600 dark:text-blue-400">This week</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-900 dark:text-green-100">Active Contributors</CardTitle>
              <Users className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{workspaceData.kpi_metrics.active_contributors}</div>
              <p className="text-xs text-green-600 dark:text-green-400">Currently active</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-900 dark:text-orange-100">Files Changed</CardTitle>
              <Activity className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">{workspaceData.kpi_metrics.files_changed}</div>
              <p className="text-xs text-orange-600 dark:text-orange-400">This week</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900 dark:text-purple-100">Sprint Completion</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{workspaceData.kpi_metrics.sprint_completion}%</div>
              <p className="text-xs text-purple-600 dark:text-purple-400">Current sprint</p>
            </CardContent>
          </Card>
        </div>

        {/* Repository Info */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Repository Information
                <Badge variant="outline" className="ml-2">
                  {workspaceData.repository.language}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Repository</div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white">
                    {workspaceData.repository.name}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Owner</div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white">
                    {workspaceData.repository.owner}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Branch</div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white">
                    {workspaceData.repository.branch}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Last Sync</div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white">
                    {new Date(workspaceData.repository.last_sync).toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {workspaceData.repository.stars} stars * {workspaceData.repository.forks} forks
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Live Status
                <Badge variant="default" className="ml-2">
                  Connected
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Status</div>
                    <div className="text-lg font-semibold text-gray-900 dark:text-white">
                      {workspaceData.repository.default_branch} branch
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Active</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Risk Level</div>
                    <div className={`text-lg font-semibold ${getRiskLevelColor(workspaceData.kpi_metrics.risk_level)}`}>
                      {workspaceData.kpi_metrics.risk_level.toUpperCase()}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Low Risk</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Commits */}
        <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <CardHeader>
            <CardTitle>Recent Commits</CardTitle>
            <CardDescription>Latest commits and changes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {workspaceData.recent_commits.map((commit) => (
                <div key={commit.id} className="flex items-start space-x-4 p-4 border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {commit.author_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {commit.message}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {commit.author_email} * {new Date(commit.commit_timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">+{commit.additions}</span>
                      <span className="text-red-600">-{commit.deletions}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {commit.changed_files} files
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Codebase Structure */}
        <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code className="h-5 w-5" />
              Codebase Structure
              <Badge variant="outline" className="ml-2">
                {workspaceData.codebase_structure.frontend.length + workspaceData.codebase_structure.backend.length + workspaceData.codebase_structure.database.length} folders
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Frontend</h4>
                <div className="space-y-2">
                  {workspaceData.codebase_structure.frontend.map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-2 border border-gray-100 dark:border-gray-700 rounded">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-blue-100 dark:bg-blue-900 rounded flex items-center justify-center">
                          <Code className="h-3 w-3 text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {item.changed && (
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        )}
                        <Badge variant={item.changed ? 'default' : 'secondary'}>
                          {item.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Backend</h4>
                <div className="space-y-2">
                  {workspaceData.codebase_structure.backend.map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-2 border border-gray-100 dark:border-gray-700 rounded">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-green-100 dark:bg-green-900 rounded flex items-center justify-center">
                          <Package className="h-3 w-3 text-green-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {item.changed && (
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        )}
                        <Badge variant={item.changed ? 'default' : 'secondary'}>
                          {item.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Database</h4>
                <div className="space-y-2">
                  {workspaceData.codebase_structure.database.map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-2 border border-gray-100 dark:border-gray-700 rounded">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 bg-orange-100 dark:bg-orange-900 rounded flex items-center justify-center">
                          <Package className="h-3 w-3 text-orange-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {item.changed && (
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        )}
                        <Badge variant={item.changed ? 'default' : 'secondary'}>
                          {item.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Architecture Diagrams */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                System Architecture
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg p-4 bg-gray-900 text-gray-100 font-mono text-sm">
                <pre>{workspaceData.architecture_diagrams.system_architecture}</pre>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Dependency Map
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg p-4 bg-gray-900 text-gray-100 font-mono text-sm">
                <pre>{workspaceData.architecture_diagrams.dependency_map}</pre>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tech Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-center">Frontend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {workspaceData.tech_stack.frontend.map((tech) => (
                  <Badge key={tech} variant="outline" className="mr-2 mb-2">
                    {tech}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-center">Backend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {workspaceData.tech_stack.backend.map((tech) => (
                  <Badge key={tech} variant="outline" className="mr-2 mb-2">
                    {tech}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-center">Database</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {workspaceData.tech_stack.database.map((tech) => (
                  <Badge key={tech} variant="outline" className="mr-2 mb-2">
                    {tech}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-center">Other</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {workspaceData.tech_stack.other.map((tech) => (
                  <Badge key={tech} variant="outline" className="mr-2 mb-2">
                    {tech}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* User Role Badge */}
        <div className="fixed bottom-4 right-4">
          <Badge variant="outline" className="shadow-lg">
            {workspaceData.user_role}
          </Badge>
        </div>
      </div>
    </div>
  );
};

export default LiveEngineeringWorkspace;
