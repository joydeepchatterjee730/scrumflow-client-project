/**
 * Codebase Explorer Page - Interactive Code Structure Visualization
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Code, 
  Folder, 
  FileText, 
  GitBranch,
  Search,
  ChevronRight,
  ChevronDown,
  Activity,
  Clock,
  Star
} from 'lucide-react';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';

interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  size?: number;
  lastModified?: string;
  language?: string;
  children?: FileNode[];
  path: string;
}

interface CodebaseStats {
  totalFiles: number;
  totalLines: number;
  totalFolders: number;
  lastUpdated: string;
  largestFile: string;
  languages: { [key: string]: number };
}

const CodebaseExplorer: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [codebase, setCodebase] = useState<FileNode[]>([]);
  const [stats, setStats] = useState<CodebaseStats | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    // Simulate API call
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Mock codebase structure
        const mockCodebase: FileNode[] = [
          {
            id: '1',
            name: 'src',
            type: 'folder',
            path: '/src',
            children: [
              {
                id: '2',
                name: 'pages',
                type: 'folder',
                path: '/src/pages',
                children: [
                  {
                    id: '3',
                    name: 'LiveEngineeringWorkspace.tsx',
                    type: 'file',
                    path: '/src/pages/LiveEngineeringWorkspace.tsx',
                    size: 24567,
                    lastModified: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
                    language: 'TypeScript'
                  },
                  {
                    id: '4',
                    name: 'AIInsights.tsx',
                    type: 'file',
                    path: '/src/pages/AIInsights.tsx',
                    size: 18234,
                    lastModified: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
                    language: 'TypeScript'
                  }
                ]
              },
              {
                id: '5',
                name: 'components',
                type: 'folder',
                path: '/src/components',
                children: [
                  {
                    id: '6',
                    name: 'ui',
                    type: 'folder',
                    path: '/src/components/ui',
                    children: [
                      {
                        id: '7',
                        name: 'loading-skeleton.tsx',
                        type: 'file',
                        path: '/src/components/ui/loading-skeleton.tsx',
                        size: 1234,
                        language: 'TypeScript'
                      },
                      {
                        id: '8',
                        name: 'empty-state.tsx',
                        type: 'file',
                        path: '/src/components/ui/empty-state.tsx',
                        size: 987,
                        language: 'TypeScript'
                      }
                    ]
                  },
                  {
                    id: '9',
                    name: 'layout',
                    type: 'folder',
                    path: '/src/components/layout',
                    children: [
                      {
                        id: '10',
                        name: 'Sidebar.tsx',
                        type: 'file',
                        path: '/src/components/layout/Sidebar.tsx',
                        size: 3456,
                        lastModified: new Date(Date.now() - 1000 * 60 * 1).toISOString(),
                        language: 'TypeScript'
                      }
                    ]
                  }
                ]
              }
            ]
          },
          {
            id: '11',
            name: 'backend',
            type: 'folder',
            path: '/backend',
            children: [
              {
                id: '12',
                name: 'routes',
                type: 'folder',
                path: '/backend/routes',
                children: [
                  {
                    id: '13',
                    name: 'workspace.py',
                    type: 'file',
                    path: '/backend/routes/workspace.py',
                    size: 5678,
                    language: 'Python'
                  },
                  {
                    id: '14',
                    name: 'ai_insights.py',
                    type: 'file',
                    path: '/backend/routes/ai_insights.py',
                    size: 4234,
                    language: 'Python'
                  }
                ]
              },
              {
                id: '15',
                name: 'models',
                type: 'folder',
                path: '/backend/models',
                children: [
                  {
                    id: '16',
                    name: 'user.py',
                    type: 'file',
                    path: '/backend/models/user.py',
                    size: 2345,
                    language: 'Python'
                  }
                ]
              }
            ]
          }
        ];

        const mockStats: CodebaseStats = {
          totalFiles: 12,
          totalLines: 45678,
          totalFolders: 4,
          lastUpdated: new Date().toISOString(),
          largestFile: 'LiveEngineeringWorkspace.tsx',
          languages: {
            'TypeScript': 8,
            'Python': 4
          }
        };

        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setCodebase(mockCodebase);
        setStats(mockStats);
      } catch (err) {
        setError('Failed to fetch codebase structure');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term.toLowerCase());
  };

  const getFileIcon = (type: string, language?: string) => {
    if (type === 'folder') {
      return <Folder className="h-4 w-4 text-blue-600" />;
    }
    
    if (language === 'TypeScript') {
      return <Code className="h-4 w-4 text-blue-500" />;
    } else if (language === 'Python') {
      return <Code className="h-4 w-4 text-green-500" />;
    }
    
    return <FileText className="h-4 w-4 text-gray-600" />;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderFileTree = (nodes: FileNode[], level: number = 0) => {
    const filteredNodes = nodes.filter(node => 
      node.name.toLowerCase().includes(searchTerm)
    );

    if (filteredNodes.length === 0) {
      return (
        <div className="text-sm text-gray-500 dark:text-gray-400 ml-6">
          No files or folders found
        </div>
      );
    }

    return (
      <div className="space-y-1">
        {filteredNodes.map((node) => (
          <div key={node.id} className="ml-6">
            <div 
              className="flex items-center space-x-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded cursor-pointer transition-colors duration-200"
              onClick={() => node.type === 'folder' && toggleFolder(node.path)}
            >
              {node.type === 'folder' && (
                expandedFolders.has(node.path) ? 
                  <ChevronDown className="h-4 w-4 text-gray-500" /> :
                  <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
              {getFileIcon(node.type, node.language)}
              <span className="flex-1 text-sm font-medium text-gray-900 dark:text-white">
                {node.name}
              </span>
              {node.size && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatFileSize(node.size)}
                </span>
              )}
            </div>
            {node.type === 'folder' && expandedFolders.has(node.path) && node.children && (
              <div className="ml-6">
                {renderFileTree(node.children, level + 1)}
              </div>
            )}
          </div>
        ))}
      </div>
    );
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
          title="Codebase Explorer Error"
          description="Unable to load codebase structure"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Codebase Explorer</h1>
        <p className="text-gray-600 dark:text-gray-400">Interactive file system visualization</p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search files and folders..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Codebase Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-900 dark:text-blue-100">Total Files</CardTitle>
              <FileText className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.totalFiles.toLocaleString()}</div>
              <p className="text-xs text-blue-600 dark:text-blue-400">All files</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-900 dark:text-green-100">Total Lines</CardTitle>
              <Code className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.totalLines.toLocaleString()}</div>
              <p className="text-xs text-green-600 dark:text-green-400">Code lines</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-purple-200 dark:border-purple-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-900 dark:text-purple-100">Total Folders</CardTitle>
              <Folder className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{stats.totalFolders.toLocaleString()}</div>
              <p className="text-xs text-purple-600 dark:text-purple-400">Directories</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-900 dark:text-orange-100">Largest File</CardTitle>
              <Star className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-semibold text-orange-900 dark:text-orange-100">{stats.largestFile}</div>
              <p className="text-xs text-orange-600 dark:text-orange-400">By size</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* File Tree */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Folder className="h-4 w-4 text-blue-600" />
                File Structure
              </CardTitle>
              <CardDescription>
                Navigate through your codebase with interactive file tree
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {renderFileTree(codebase)}
            </CardContent>
          </Card>
        </div>

        {/* Languages Distribution */}
        <div>
          <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Code className="h-4 w-4 text-purple-600" />
                Languages Distribution
              </CardTitle>
              <CardDescription>
                Codebase breakdown by programming language
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {stats && Object.entries(stats.languages).map(([language, count]) => (
                  <div key={language} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"></div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">{language}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="text-sm text-gray-600 dark:text-gray-400">{count} files</div>
                      <Badge variant="outline">{((count / 12) * 100).toFixed(0)}%</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CodebaseExplorer;
