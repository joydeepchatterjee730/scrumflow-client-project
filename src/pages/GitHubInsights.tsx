/**
 * GitHub Insights Page - Repository Analytics and Monitoring
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Github, 
  GitBranch, 
  Activity, 
  Users, 
  TrendingUp,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';

interface GitHubInsight {
  id: string;
  title: string;
  description: string;
  type: 'commit' | 'pull_request' | 'issue' | 'release' | 'security';
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  actionable: boolean;
}

interface RepositoryStats {
  totalCommits: number;
  totalPullRequests: number;
  totalIssues: number;
  totalReleases: number;
  activeContributors: number;
  lastSync: string;
}

const GitHubInsights: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<GitHubInsight[]>([]);
  const [stats, setStats] = useState<RepositoryStats | null>(null);

  useEffect(() => {
    // Simulate API call
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Mock data
        const mockInsights: GitHubInsight[] = [
          {
            id: '1',
            title: 'High Activity Detected',
            description: 'Repository shows 45% increase in commit activity this week',
            type: 'commit',
            severity: 'medium',
            timestamp: new Date().toISOString(),
            actionable: true
          },
          {
            id: '2',
            title: 'Security Alert',
            description: 'Potential security vulnerability detected in dependencies',
            type: 'security',
            severity: 'high',
            timestamp: new Date().toISOString(),
            actionable: true
          },
          {
            id: '3',
            title: 'New Release Available',
            description: 'Version 2.1.0 has been released with performance improvements',
            type: 'release',
            severity: 'low',
            timestamp: new Date().toISOString(),
            actionable: true
          }
        ];

        const mockStats: RepositoryStats = {
          totalCommits: 1247,
          totalPullRequests: 89,
          totalIssues: 34,
          totalReleases: 12,
          activeContributors: 8,
          lastSync: new Date().toISOString()
        };

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setInsights(mockInsights);
        setStats(mockStats);
      } catch (err) {
        setError('Failed to fetch GitHub insights');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'low': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'medium': return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case 'high': return <AlertCircle className="h-4 w-4 text-orange-600" />;
      case 'critical': return <AlertCircle className="h-4 w-4 text-red-600" />;
      default: return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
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
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          title="GitHub Insights Error"
          description="Unable to load repository insights and analytics"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">GitHub Insights</h1>
        <p className="text-gray-600 dark:text-gray-400">Real-time repository monitoring and analytics</p>
      </div>

      {/* Repository Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">Total Commits</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.totalCommits.toLocaleString()}</div>
              <p className="text-xs text-blue-600 dark:text-blue-400">All time</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-900 dark:text-green-100">Pull Requests</CardTitle>
              <GitBranch className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.totalPullRequests}</div>
              <p className="text-xs text-green-600 dark:text-green-400">Active</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-900 dark:text-orange-100">Open Issues</CardTitle>
              <AlertCircle className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">{stats.totalIssues}</div>
              <p className="text-xs text-orange-600 dark:text-orange-400">Need attention</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900 dark:text-purple-100">Contributors</CardTitle>
              <Users className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{stats.activeContributors}</div>
              <p className="text-xs text-purple-600 dark:text-purple-400">Active this week</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Insights Feed */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Recent Insights</h2>
        
        {insights.length === 0 ? (
          <EmptyState
            title="No Insights Available"
            description="GitHub insights will appear here once repository activity is detected"
            icon={<Github className="h-12 w-12 text-gray-400" />}
          />
        ) : (
          <div className="space-y-4">
            {insights.map((insight) => (
              <Card key={insight.id} className="hover:shadow-lg transition-shadow duration-200">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${getSeverityColor(insight.severity)}`}>
                      {getSeverityIcon(insight.severity)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {insight.title}
                        </h3>
                        <Badge variant={insight.severity === 'critical' ? 'destructive' : 'secondary'}>
                          {insight.severity}
                        </Badge>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-3">
                        {insight.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500 dark:text-gray-500">
                          {new Date(insight.timestamp).toLocaleString()}
                        </span>
                        {insight.actionable && (
                          <Button size="sm" variant="outline">
                            Take Action
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GitHubInsights;
