/**
 * GitHub Analytics Dashboard Component
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { 
  Github, 
  GitBranch, 
  Users, 
  Activity, 
  TrendingUp,
  TrendingDown,
  FileText,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Settings,
  ExternalLink
} from 'lucide-react';
import { useWebSocket } from '@/hooks/useWebSocket';

interface DashboardData {
  repository: {
    id: number;
    name: string;
    full_name: string;
    description: string;
    default_branch: string;
    language: string;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    created_at: string;
    updated_at: string;
    owner: {
      login: string;
      avatar_url: string;
    };
  };
  analytics: {
    period_days: number;
    total_commits: number;
    total_additions: number;
    total_deletions: number;
    net_changes: number;
    unique_authors: number;
    top_authors: Array<{
      name: string;
      commits: number;
      additions: number;
      deletions: number;
    }>;
    file_extensions: Record<string, { files: number; additions: number; deletions: number }>;
    daily_commits: Record<string, number>;
    avg_commits_per_day: number;
    most_active_day: [string, number];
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
  recent_changes: Array<{
    id: number;
    file_path: string;
    file_name: string;
    change_type: string;
    additions: number;
    deletions: number;
  }>;
  branches: Array<{
    name: string;
    protected: boolean;
    default: boolean;
  }>;
  sync_history: Array<{
    id: number;
    sync_type: string;
    status: string;
    commits_processed: number;
    files_processed: number;
    started_at: string;
    completed_at: string | null;
  }>;
  generated_at: string;
}

const GitHubAnalyticsDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDays, setSelectedDays] = useState(30);

  // WebSocket for real-time updates
  const { isConnected } = useWebSocket('github-updates');

  useEffect(() => {
    fetchDashboardData();
  }, [selectedDays]);

  useEffect(() => {
    // Listen for WebSocket updates
    const handleMessage = (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'github_webhook') {
          // Refresh data when GitHub webhook is received
          fetchDashboardData();
        }
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
      }
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/github-api/dashboard?days=${selectedDays}`);
      const data = await response.json();
      
      if (response.ok) {
        setDashboardData(data);
      } else {
        setError(data.detail || 'Failed to load dashboard data');
      }
    } catch (err) {
      setError('Error loading dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const getDailyChartData = () => {
    if (!dashboardData?.analytics.daily_commits) return [];
    
    return Object.entries(dashboardData.analytics.daily_commits).map(([date, commits]) => ({
      date: new Date(date).toLocaleDateString(),
      commits
    }));
  };

  const getFileExtensionData = () => {
    if (!dashboardData?.analytics.file_extensions) return [];
    
    return Object.entries(dashboardData.analytics.file_extensions).map(([ext, data]) => ({
      name: ext === 'no-extension' ? 'No Extension' : ext.toUpperCase(),
      files: data.files,
      additions: data.additions,
      deletions: data.deletions
    }));
  };

  const getTopAuthorsData = () => {
    if (!dashboardData?.analytics.top_authors) return [];
    
    return dashboardData.analytics.top_authors.map(author => ({
      name: author.name,
      commits: author.commits,
      additions: author.additions,
      deletions: author.deletions
    }));
  };

  const getFileChangeTypeData = () => {
    if (!dashboardData?.recent_changes) return [];
    
    const changeTypes = dashboardData.recent_changes.reduce((acc, change) => {
      acc[change.change_type] = (acc[change.change_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(changeTypes).map(([type, count]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      count
    }));
  };

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading GitHub analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 mx-auto mb-2 text-red-500" />
          <p className="text-red-600">{error}</p>
          <Button onClick={fetchDashboardData} className="mt-2">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Github className="h-12 w-12 mx-auto mb-2 text-gray-400" />
          <p className="text-gray-500">No GitHub data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Github className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold">GitHub Analytics Dashboard</h1>
            <p className="text-gray-500">
              {dashboardData.repository.full_name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-300'}`}></div>
            <span className="text-sm">
              {isConnected ? 'Live' : 'Offline'}
            </span>
          </div>
          <select
            value={selectedDays}
            onChange={(e) => setSelectedDays(Number(e.target.value))}
            className="px-3 py-1 border rounded text-sm"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh} 
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.open(`https://github.com/${dashboardData.repository.full_name}`, '_blank')}
          >
            <ExternalLink className="h-4 w-4 mr-1" />
            View on GitHub
          </Button>
        </div>
      </div>

      {/* Repository Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Github className="h-4 w-4" />
              <span className="font-medium">Repository</span>
            </div>
            <p className="text-lg font-bold">{dashboardData.repository.name}</p>
            <p className="text-sm text-gray-500">{dashboardData.repository.default_branch}</p>
            <Badge variant="outline" className="mt-1">
              {dashboardData.repository.language || 'Unknown'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="h-4 w-4" />
              <span className="font-medium">Total Commits</span>
            </div>
            <p className="text-2xl font-bold">{dashboardData.analytics.total_commits}</p>
            <p className="text-sm text-gray-500">
              Last {selectedDays} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-4 w-4" />
              <span className="font-medium">Contributors</span>
            </div>
            <p className="text-2xl font-bold">{dashboardData.analytics.unique_authors}</p>
            <p className="text-sm text-gray-500">
              Active authors
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4" />
              <span className="font-medium">Net Changes</span>
            </div>
            <p className="text-2xl font-bold">
              {dashboardData.analytics.net_changes > 0 ? '+' : ''}{dashboardData.analytics.net_changes}
            </p>
            <p className="text-sm text-gray-500">
              {dashboardData.analytics.total_additions} additions, {dashboardData.analytics.total_deletions} deletions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Commit Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Daily Commit Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={getDailyChartData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area 
                    type="monotone" 
                    dataKey="commits" 
                    stroke="#8884d8" 
                    fill="#8884d8" 
                    fillOpacity={0.3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Contributors */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Top Contributors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getTopAuthorsData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="commits" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* File Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Extensions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              File Extensions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={getFileExtensionData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    nameKey="name"
                  >
                    {getFileExtensionData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* File Change Types */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              File Change Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getFileChangeTypeData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#ffc658" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Commits */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Recent Commits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {dashboardData.recent_commits.slice(0, 10).map((commit) => (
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
                        {new Date(commit.commit_timestamp).toLocaleDateString()}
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
                      <Badge variant="outline" className="text-xs">
                        {commit.changed_files} files
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Sync History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Sync History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {dashboardData.sync_history.slice(0, 10).map((sync) => (
                <div key={sync.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      sync.status === 'success' ? 'bg-green-500' :
                      sync.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
                    }`}></div>
                    <div>
                      <div className="font-medium text-sm capitalize">{sync.sync_type}</div>
                      <div className="text-xs text-gray-500">
                        {new Date(sync.started_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {sync.commits_processed} commits
                    </div>
                    <div className="text-xs text-gray-500">
                      {sync.files_processed} files
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Alert */}
      <Alert>
        <CheckCircle className="h-4 w-4" />
        <AlertDescription>
          Dashboard data last updated: {new Date(dashboardData.generated_at).toLocaleString()}
          {isConnected && ' - Real-time updates enabled'}
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default GitHubAnalyticsDashboard;
