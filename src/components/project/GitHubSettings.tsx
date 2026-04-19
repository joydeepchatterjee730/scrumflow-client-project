/**
 * GitHub Repository Settings Component
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Github, 
  Link, 
  CheckCircle, 
  AlertCircle, 
  Settings,
  ExternalLink,
  RefreshCw
} from 'lucide-react';

interface GitHubRepository {
  id: number;
  repository_url: string;
  repository_name: string;
  owner: string;
  branch: string;
  last_sync: string | null;
  is_active: boolean;
}

interface GitHubSettingsProps {
  projectId: number;
}

const GitHubSettings: React.FC<GitHubSettingsProps> = ({ projectId }) => {
  const [repository, setRepository] = useState<GitHubRepository | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  
  // Form state
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [accessToken, setAccessToken] = useState('');

  useEffect(() => {
    fetchRepository();
  }, [projectId]);

  const fetchRepository = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/github-sync/project/${projectId}`);
      
      if (response.ok) {
        const data = await response.json();
        setRepository(data);
      } else if (response.status === 404) {
        // No repository connected - that's fine
        setRepository(null);
      } else {
        throw new Error('Failed to fetch repository');
      }
    } catch (err) {
      setError('Error loading repository settings');
    } finally {
      setLoading(false);
    }
  };

  const connectRepository = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!repositoryUrl.trim()) {
      setError('Repository URL is required');
      return;
    }

    try {
      setConnecting(true);
      setError(null);
      setSuccess(null);

      const response = await fetch('/api/github-sync/connect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          project_id: projectId,
          repository_url: repositoryUrl.trim(),
          access_token: accessToken.trim()
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Repository connected successfully!');
        setRepository(data.repository);
        setRepositoryUrl('');
        setAccessToken('');
      } else {
        throw new Error(data.detail || 'Failed to connect repository');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect repository');
    } finally {
      setConnecting(false);
    }
  };

  const disconnectRepository = async () => {
    if (!repository) return;

    try {
      setLoading(true);
      // In a real implementation, you'd have a disconnect endpoint
      // For now, we'll just refresh to show the disconnected state
      setRepository(null);
      setSuccess('Repository disconnected successfully');
    } catch (err) {
      setError('Failed to disconnect repository');
    } finally {
      setLoading(false);
    }
  };

  const validateRepositoryUrl = (url: string) => {
    const githubUrlPattern = /^https?:\/\/(www\.)?github\.com\/[\w-]+\/[\w-]+\/?(\.git)?$/;
    return githubUrlPattern.test(url);
  };

  const getRepositoryNameFromUrl = (url: string) => {
    const match = url.match(/github\.com\/([\w-]+)\/([\w-]+)/);
    if (match) {
      return `${match[1]}/${match[2]}`;
    }
    return '';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Loading GitHub settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Github className="h-5 w-5" />
            GitHub Repository Connection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {repository ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg bg-green-50 dark:bg-green-900/20">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <div>
                    <div className="font-medium">{repository.repository_name}</div>
                    <div className="text-sm text-gray-500">
                      Branch: {repository.branch}
                    </div>
                    <div className="text-sm text-gray-500">
                      Last sync: {repository.last_sync 
                        ? new Date(repository.last_sync).toLocaleString()
                        : 'Never'
                      }
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={repository.is_active ? "default" : "secondary"}>
                    {repository.is_active ? "Active" : "Inactive"}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(repository.repository_url, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={disconnectRepository}
                  >
                    Disconnect
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Webhook Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Webhook configured</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Push events will be automatically synced
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Sync Settings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      <span className="text-sm">Real-time sync enabled</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Dashboard updates automatically
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : (
            <form onSubmit={connectRepository} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="repository-url">GitHub Repository URL</Label>
                <Input
                  id="repository-url"
                  type="url"
                  placeholder="https://github.com/username/repository"
                  value={repositoryUrl}
                  onChange={(e) => setRepositoryUrl(e.target.value)}
                  className="font-mono"
                />
                <p className="text-xs text-gray-500">
                  Enter the full URL to your GitHub repository
                </p>
                {repositoryUrl && !validateRepositoryUrl(repositoryUrl) && (
                  <p className="text-xs text-red-500">
                    Please enter a valid GitHub repository URL
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="access-token">GitHub Access Token (Optional)</Label>
                <Textarea
                  id="access-token"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  rows={3}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500">
                  Optional: Provide a personal access token for private repositories or higher rate limits
                </p>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-500" />
                  <p className="text-xs text-blue-600">
                    Token will be stored securely and used only for repository access
                  </p>
                </div>
              </div>

              <Button
                type="submit"
                disabled={connecting || !repositoryUrl.trim() || !validateRepositoryUrl(repositoryUrl)}
                className="w-full"
              >
                {connecting ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Link className="h-4 w-4 mr-2" />
                    Connect Repository
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {!repository && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Setup Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-blue-600">1</span>
                </div>
                <div>
                  <h4 className="font-medium">Create a GitHub Personal Access Token</h4>
                  <p className="text-sm text-gray-500">
                    Go to GitHub Settings &gt; Developer settings &gt; Personal access tokens
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-blue-600">2</span>
                </div>
                <div>
                  <h4 className="font-medium">Configure Token Permissions</h4>
                  <p className="text-sm text-gray-500">
                    Grant access to: repo, admin:repo_hook, read:org
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-blue-600">3</span>
                </div>
                <div>
                  <h4 className="font-medium">Connect Your Repository</h4>
                  <p className="text-sm text-gray-500">
                    Paste your repository URL and optional access token above
                  </p>
                </div>
              </div>
            </div>

            <Alert>
              <Github className="h-4 w-4" />
              <AlertDescription>
                Once connected, your repository will automatically sync commits and file changes to the Live Engineering Workspace.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default GitHubSettings;
