/**
 * Main Workspace Dashboard Component
 * Role-based dashboard for Product Owner, Scrum Master, and Developer
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { 
  Github, 
  Users, 
  GitBranch, 
  Activity, 
  TrendingUp,
  Clock,
  FileText,
  Code,
  Settings
} from 'lucide-react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useTheme } from '@/hooks/useTheme';
import ArchitectureVisualization from './ArchitectureVisualization';
import MetricsVisualization from './MetricsVisualization';

interface WorkspaceData {
  project: {
    id: number;
    name: string;
    description: string;
  };
  repository: {
    id: number;
    repository_name: string;
    owner: string;
    branch: string;
    last_sync: string;
  };
  commits: Array<{
    id: number;
    commit_hash: string;
    author_name: string;
    message: string;
    commit_date: string;
    additions: number;
    deletions: number;
  }>;
  architecture: {
    id: number;
    snapshot_data: {
      mermaid: {
        graphTD: string[];
      };
      components: {
        frontend: string[];
        backend: string[];
        database: string[];
        infrastructure: string[];
      };
    };
    tech_stack: string[];
  };
  metrics: Array<{
    metric_type: string;
    metric_value: number;
    recorded_at: string;
  }>;
  recent_changes: Array<{
    file_path: string;
    change_type: string;
    programming_language: string;
  }>;
  user_role: string;
}

const WorkspaceDashboard: React.FC<{ projectId: number }> = ({ projectId }) => {
  const [workspaceData, setWorkspaceData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState('overview');
  const { theme, toggleTheme } = useTheme();

  // WebSocket for real-time updates
  const { lastMessage } = useWebSocket(`ws://localhost:8000/ws/projects/${projectId}`);

  useEffect(() => {
    fetchWorkspaceData();
  }, [projectId]);

  useEffect(() => {
    if (lastMessage) {
      const message = JSON.parse(lastMessage.data);
      if (message.type === 'github_webhook') {
        // Refresh data when GitHub webhook is received
        fetchWorkspaceData();
      }
    }
  }, [lastMessage]);

  const fetchWorkspaceData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/github/workspace/${projectId}`);
      const data = await response.json();
      
      if (response.ok) {
        setWorkspaceData(data);
      } else {
        setError(data.error || 'Failed to load workspace data');
      }
    } catch (err) {
      setError('Error loading workspace data');
    } finally {
      setLoading(false);
    }
  };

  const renderDeveloperView = () => (
    <div className="space-y-6">
      {/* Code Editor Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Code Editor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96 border rounded-lg bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <Code className="h-12 w-12 mx-auto mb-2" />
                <p>Monaco Editor Integration</p>
                <p className="text-sm">Ready for implementation</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* File Tree */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Repository Files
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 border rounded-lg p-4 overflow-auto bg-gray-50 dark:bg-gray-900">
            {workspaceData?.recent_changes && workspaceData.recent_changes.length > 0 ? (
              <div className="space-y-2">
                {workspaceData.recent_changes.slice(0, 20).map((change, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        change.change_type === 'added' ? 'default' :
                        change.change_type === 'modified' ? 'secondary' : 'destructive'
                      }>
                        {change.change_type}
                      </Badge>
                      <span className="text-sm font-mono">{change.file_path}</span>
                    </div>
                    {change.programming_language && (
                      <Badge variant="outline" className="text-xs">
                        {change.programming_language}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                <FileText className="h-8 w-8" />
                <p className="ml-2">No recent file changes</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderScrumMasterView = () => (
    <div className="space-y-6">
      {/* Sprint Progress */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Sprint Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getSprintProgressData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="completed" stroke="#8884d8" strokeWidth={2} />
                  <Line type="monotone" dataKey="planned" stroke="#82ca9d" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Team Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getTeamActivityData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="commits" fill="#8884d8" />
                  <Bar dataKey="pullRequests" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Commit Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Recent Commits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {workspaceData?.commits && workspaceData.commits.length > 0 ? (
              workspaceData.commits.slice(0, 10).map((commit, index) => (
                <div key={commit.id} className="flex items-start gap-3 p-3 border rounded-lg">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-semibold text-blue-600">
                        {commit.author_name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{commit.author_name}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(commit.commit_date).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 truncate">
                      {commit.message}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">
                        +{commit.additions}
                      </Badge>
                      <Badge variant="destructive" className="text-xs">
                        -{commit.deletions}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <GitBranch className="h-8 w-8 mx-auto mb-2" />
                <p>No recent commits</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderProductOwnerView = () => (
    <div className="space-y-6">
      {/* Feature Completion */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Feature Completion</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">78%</div>
              <p className="text-sm text-gray-500">Overall Progress</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Sprints</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">3</div>
              <p className="text-sm text-gray-500">Currently Active</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Velocity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">42</div>
              <p className="text-sm text-gray-500">Points per Sprint</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Roadmap */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Progress Roadmap
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={getRoadmapData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="milestone" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="planned" stroke="#8884d8" strokeWidth={2} />
                <Line type="monotone" dataKey="actual" stroke="#82ca9d" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Tech Stack Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Technology Stack
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={getTechStackData()}
                  cx="50%"
                  cy="50%"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  nameKey="name"
                >
                  {getTechStackData().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const getSprintProgressData = () => [
    { date: 'Mon', completed: 5, planned: 8 },
    { date: 'Tue', completed: 12, planned: 15 },
    { date: 'Wed', completed: 18, planned: 20 },
    { date: 'Thu', completed: 25, planned: 28 },
    { date: 'Fri', completed: 32, planned: 35 },
  ];

  const getTeamActivityData = () => [
    { name: 'John', commits: 12, pullRequests: 3 },
    { name: 'Jane', commits: 8, pullRequests: 5 },
    { name: 'Bob', commits: 15, pullRequests: 2 },
    { name: 'Alice', commits: 6, pullRequests: 4 },
  ];

  const getRoadmapData = () => [
    { milestone: 'Q1', planned: 100, actual: 95 },
    { milestone: 'Q2', planned: 120, actual: 110 },
    { milestone: 'Q3', planned: 140, actual: 125 },
    { milestone: 'Q4', planned: 160, actual: 145 },
  ];

  const getTechStackData = () => {
    if (!workspaceData?.architecture?.tech_stack) return [];
    
    const techCount = workspaceData.architecture.tech_stack.reduce((acc, tech) => {
      acc[tech] = (acc[tech] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(techCount).map(([name, value]) => ({
      name,
      value
    }));
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading workspace...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Github className="h-12 w-12 mx-auto mb-2 text-red-500" />
          <p className="text-red-600">{error}</p>
          <Button onClick={fetchWorkspaceData} className="mt-2">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!workspaceData) {
    return null;
  }

  const renderRoleBasedView = () => {
    switch (workspaceData.user_role) {
      case 'developer':
        return renderDeveloperView();
      case 'scrum_master':
        return renderScrumMasterView();
      case 'product_owner':
        return renderProductOwnerView();
      default:
        return (
          <div className="text-center py-8">
            <p className="text-gray-500">Unknown role: {workspaceData.user_role}</p>
          </div>
        );
    }
  };

  return (
    <div className="workspace-dashboard p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{workspaceData.project.name}</h1>
          <p className="text-gray-500">{workspaceData.project.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="flex items-center gap-1">
            <Github className="h-3 w-3" />
            {workspaceData.repository.repository_name}
          </Badge>
          <Select value={activeView} onValueChange={setActiveView}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="overview">Overview</SelectItem>
              <SelectItem value="commits">Commits</SelectItem>
              <SelectItem value="architecture">Architecture</SelectItem>
              <SelectItem value="metrics">Metrics</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </Button>
        </div>
      </div>

      {/* Role-based Content */}
      <Tabs value={activeView} onValueChange={setActiveView}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="commits">Commits</TabsTrigger>
          <TabsTrigger value="architecture">Architecture</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="mt-6">
          {renderRoleBasedView()}
        </TabsContent>
        
        <TabsContent value="commits" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Commits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {workspaceData.commits.map((commit) => (
                  <div key={commit.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-blue-600">
                          {commit.author_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">{commit.author_name}</span>
                        <span className="text-sm text-gray-500">
                          {new Date(commit.commit_date).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {commit.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="architecture" className="mt-6">
          <ArchitectureVisualization 
            architecture={workspaceData.architecture} 
            techStack={workspaceData.architecture.tech_stack}
          />
        </TabsContent>
        
        <TabsContent value="metrics" className="mt-6">
          <MetricsVisualization metrics={workspaceData.metrics} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WorkspaceDashboard;
